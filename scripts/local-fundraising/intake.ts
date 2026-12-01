import { readFile, readdir, writeFile, access } from 'node:fs/promises';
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
  const domains = new Set(catalog.map(p => new URL(p.identity.website).hostname.replace(/^www\./, '')));
  for (const p of batch.providers) {
    if (identities.has(p.identity.slug) || domains.has(new URL(p.identity.website).hostname.replace(/^www\./, ''))) throw new Error(`Existing brand; update its canonical record instead: ${p.identity.slug}`);
    identities.add(p.identity.slug); domains.add(new URL(p.identity.website).hostname.replace(/^www\./, ''));
  }
  validateLocalReferences([...catalog, ...batch.providers], [...existingLocations.map(l => locationSchema.parse(l)), ...batch.locations]);
  return batch;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, file] = process.argv.slice(2);
  if (!['validate', 'publish'].includes(command) || !file) throw new Error('Usage: node scripts/local-fundraising/intake.ts validate|publish batch.json [--write]');
  const catalog = await readCatalog();
  const existingLocations = await readLocations();
  const batch = await validateBatch(JSON.parse(await readFile(file, 'utf8')), catalog, existingLocations);
  if (command === 'publish' && process.argv.includes('--write')) {
    if (!batch.approval) throw new Error('Publication requires explicit editorial approval');
    // Preflight every destination. Never overwrite existing providers or location files.
    const grouped = Map.groupBy(batch.locations, l => l.provider_slug);
    const writes = [...batch.providers.map(p => [`src/content/providers/${p.identity.slug}.yaml`, dump(p, { lineWidth: -1, noRefs: true })]), ...[...grouped].map(([slug, records]) => [`src/content/locations/${slug}.json`, JSON.stringify({provider_slug: slug, locations: records}, null, 2)+'\n'])];
    for (const [path] of writes) { try { await access(path); throw new Error(`Refusing overwrite: ${path}`); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; } }
    for (const [path, content] of writes) await writeFile(path, content, { flag: 'wx' });
  }
  console.log(`Validated ${batch.providers.length} new providers and ${batch.locations.length} linked locations. ${command === 'publish' && process.argv.includes('--write') ? 'Files written; run local validation/build before commit.' : 'No files changed.'}`);
}
