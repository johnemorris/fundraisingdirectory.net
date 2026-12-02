import { readFile, readdir, writeFile, access, rename, unlink } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { load, dump } from 'js-yaml';
import { z } from 'astro/zod';
import { providerSchema } from '../../src/data/providerSchema.ts';
import { locationSchema, validateLocalReferences } from '../../src/data/localRecords.ts';
export const localBatchSchema = z.object({
  providers: z.array(providerSchema), locations: z.array(locationSchema),
  approval: z.object({ approved: z.literal(true), basis: z.string().min(1) }).optional(),
});
export async function readCatalog(root = '.') {
  return Promise.all((await readdir(`${root}/src/content/providers`)).filter(f => f.endsWith('.yaml')).map(async f => providerSchema.parse(load(await readFile(`${root}/src/content/providers/${f}`, 'utf8')))));
}
export async function readLocations(root = '.') {
  return (await Promise.all((await readdir(`${root}/src/content/locations`)).filter(f => f.endsWith('.json')).map(async f => JSON.parse(await readFile(`${root}/src/content/locations/${f}`, 'utf8')).locations))).flat();
}
export async function validateBatch(input: unknown, catalog: Awaited<ReturnType<typeof readCatalog>>, existingLocations: unknown[] = []) {
  const batch = localBatchSchema.parse(input);
  const identities = new Set(catalog.map(p => p.identity.slug));
  const brands = new Set(catalog.map(p => p.identity.brand_id));
  const domains = new Set(catalog.map(p => new URL(p.identity.website).hostname.replace(/^www\./, '')));
  for (const p of batch.providers) {
    if (identities.has(p.identity.slug) || domains.has(new URL(p.identity.website).hostname.replace(/^www\./, ''))) throw new Error(`Existing brand; update its canonical record instead: ${p.identity.slug}`);
    if (brands.has(p.identity.brand_id)) throw new Error(`Existing canonical brand ID: ${p.identity.brand_id}`);
    brands.add(p.identity.brand_id);
    identities.add(p.identity.slug); domains.add(new URL(p.identity.website).hostname.replace(/^www\./, ''));
  }
  const plan = planLocationAppend(batch.locations, existingLocations);
  validateLocalReferences([...catalog, ...batch.providers], [...existingLocations.map(l => locationSchema.parse(l)), ...plan.additions]);
  return batch;
}
/** Identical IDs are retries; changed IDs and same-address aliases require explicit review. */
export function planLocationAppend(incoming: unknown[], existing: unknown[]) {
  const current = existing.map(l => locationSchema.parse(l));
  const additions: typeof current = [], skipped: string[] = [];
  const seen = new Set<string>();
  const addressKey = (l: typeof current[number]) => l.kind === 'storefront'
    ? [l.provider_slug, l.state, l.address, l.city].map(v => v.toLowerCase().replace(/[^a-z0-9]/g, '')).join('|') : null;
  for (const raw of incoming) {
    const location = locationSchema.parse(raw);
    if (seen.has(location.id)) throw new Error(`Duplicate location in batch: ${location.id}`);
    seen.add(location.id);
    const same = current.find(l => l.id === location.id);
    if (same) {
      if (!isDeepStrictEqual(same, location)) throw new Error(`Conflicting existing location ID: ${location.id}`);
      skipped.push(location.id); continue;
    }
    const key = addressKey(location);
    if (key && [...current, ...additions].some(l => addressKey(l) === key)) throw new Error(`Duplicate provider/address: ${location.id}`);
    if (location.kind === 'territory' && [...current,...additions].some(l=>l.provider_slug===location.provider_slug && l.name.toLowerCase()===location.name.toLowerCase())) throw new Error(`Duplicate territory: ${location.id}`);
    additions.push(location);
  }
  return { additions, skipped };
}
export async function publishBatch(input: unknown, root = '.') {
  const lockPath = `${root}/src/content/locations/.intake.lock`;
  await writeFile(lockPath, String(process.pid), {flag:'wx'});
  const staged: string[] = [];
  try {
    const catalog = await readCatalog(root), existing = await readLocations(root);
    // Allow an exact provider retry while still rejecting changes to canonical records.
    const parsed = localBatchSchema.parse(input);
    const fresh = parsed.providers.filter(p => {
      const old = catalog.find(c => c.identity.slug === p.identity.slug);
      if (!old) return true;
      if (!isDeepStrictEqual(old,p)) throw new Error(`Conflicting existing provider: ${p.identity.slug}`);
      return false;
    });
    const batch = await validateBatch({...parsed,providers:fresh},catalog,existing);
    if (!batch.approval) throw new Error('Publication requires explicit editorial approval');
    const plan = planLocationAppend(batch.locations,existing);
    const writes: {path:string;before:string|null;after:string}[] = [];
    for (const p of fresh) writes.push({path:`${root}/src/content/providers/${p.identity.slug}.yaml`,before:null,after:dump(p,{lineWidth:-1,noRefs:true})});
    for (const [slug, records] of Map.groupBy(plan.additions,l=>l.provider_slug)) {
      const path = `${root}/src/content/locations/${slug}.json`;
      let before: string|null = null;
      try { before = await readFile(path,'utf8'); } catch(e) { if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e; }
      const document = before ? JSON.parse(before) : {provider_slug:slug,locations:[]};
      if(document.provider_slug!==slug)throw new Error('Location file owner mismatch');
      document.locations.push(...records);
      writes.push({path,before,after:JSON.stringify(document,null,2)+'\n'});
    }
    for (const [i,w] of writes.entries()) {
      const temp = `${w.path}.intake-${process.pid}-${i}`;
      await writeFile(temp,w.after,{flag:'wx'});staged.push(temp);
    }
    // Compare every original before replacing any file; refuse concurrent edits.
    for(const w of writes){let actual:string|null=null;try{actual=await readFile(w.path,'utf8');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}if(actual!==w.before)throw new Error(`Concurrent destination edit: ${w.path}`);}
    const completed: typeof writes = [];
    try { for (const [i,w] of writes.entries()) {await rename(staged[i],w.path);completed.push(w);} }
    catch(error){for(const w of completed.reverse()){if(await readFile(w.path,'utf8')!==w.after)throw new Error(`Concurrent edit during recovery: ${w.path}`);if(w.before===null)await unlink(w.path);else await writeFile(w.path,w.before);}throw error;}
    return {providersAdded:fresh.length,locationsAdded:plan.additions.length,locationsSkipped:plan.skipped.length};
  } finally {
    for(const p of staged)await unlink(p).catch(e=>{if(e.code!=='ENOENT')throw e;});
    await unlink(lockPath);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command,file,...flags] = process.argv.slice(2);
  if(!['validate','publish'].includes(command)||!file||flags.some(f=>!['--write','--dry-run'].includes(f)) || flags.includes('--write')&&flags.includes('--dry-run')) throw new Error('Usage: intake.ts validate|publish batch.json [--write | --dry-run]');
  const input=JSON.parse(await readFile(file,'utf8'));
  if(command==='publish'&&flags.includes('--write')) console.log(JSON.stringify(await publishBatch(input)));
  else {
    const catalog=await readCatalog(), existing=await readLocations();
    const parsed=localBatchSchema.parse(input);
    const providers=parsed.providers.filter(p=>{const old=catalog.find(c=>c.identity.slug===p.identity.slug);if(!old)return true;if(!isDeepStrictEqual(old,p))throw new Error(`Conflicting existing provider: ${p.identity.slug}`);return false;});
    const batch=await validateBatch({...parsed,providers},catalog,existing);
    const plan=planLocationAppend(batch.locations,existing);
    console.log(JSON.stringify({dryRun:true,providersAdded:providers.length,locationsAdded:plan.additions.length,locationsSkipped:plan.skipped.length}));
  }
}
