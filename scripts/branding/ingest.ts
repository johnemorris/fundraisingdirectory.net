/** Local, review-first ingestion. Never downloads assets or changes program verification dates. */
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { brandSchema } from '../../src/data/brandSchema.ts';
import { validateBrands } from './catalog.ts';
import { readCatalog } from '../local-fundraising/intake.ts';
const [candidatePath, ...flags] = process.argv.slice(2);
if (!candidatePath || flags.some(f => f !== '--write')) throw new Error('Usage: node scripts/branding/ingest.ts reviewed-candidate.json [--write]');
// Candidate format: { brand: complete canonical record, files: { "/brands/brand-id/primary.png": "relative-local-file.png" } }
const candidate = JSON.parse(await readFile(candidatePath, 'utf8'));
const brand = brandSchema.parse(candidate.brand);
const catalog = JSON.parse(await readFile('src/data/branding/catalog.json', 'utf8'));
if (!catalog.some((b:any) => b.id === brand.id)) throw new Error('Create/review the canonical business and brand linkage first');
const next = catalog.map((b:any) => b.id === brand.id ? brand : b);
const staged = new Map<string,Buffer>();
for (const [path, local] of Object.entries(candidate.files ?? {})) {
  if (!Object.values(brand.variants).some(a => a?.path === path)) throw new Error('Unregistered input file');
  staged.set(path, await readFile(resolve(dirname(candidatePath), local as string)));
}
await validateBrands(next, await readCatalog(), path => staged.has(path) ? Promise.resolve(staged.get(path)!) : readFile(`public${path}`));
if (flags.includes('--write')) {
  for (const path of staged.keys()) {
    try { await access(`public${path}`); } catch(error) { if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error; }
    throw new Error(`Refusing asset overwrite: ${path}`);
  }
  for (const [path, bytes] of staged) { await mkdir(dirname(`public${path}`), {recursive:true}); await writeFile(`public${path}`, bytes, {flag:'wx'}); }
  await writeFile('src/data/branding/catalog.json', JSON.stringify(next, null, 2) + '\n');
}
console.log(`${flags.includes('--write') ? 'Ingested' : 'Validated dry run for'} ${brand.id}. Review the diff and run npm run branding:validate.`);
