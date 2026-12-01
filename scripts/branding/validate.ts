import { readFile, readdir } from 'node:fs/promises';
import { readCatalog } from '../local-fundraising/intake.ts';
import { validateBrands } from './catalog.ts';
const catalog = JSON.parse(await readFile('src/data/branding/catalog.json', 'utf8'));
const result = await validateBrands(catalog, await readCatalog());
const used = new Set(catalog.flatMap((b:any) => Object.values(b.variants).map((a:any) => a.path)));
for (const file of await readdir('public/brands', {recursive:true, withFileTypes:true})) {
  if (file.isFile()) {
    const path = `${file.parentPath}/${file.name}`.replace(/^public/, '');
    if (!used.has(path)) throw new Error(`Unregistered brand asset: ${path}`);
  }
}
console.log(`Brand validation passed: ${result.brands} canonical brands, ${result.withAssets} with reviewed logos, ${result.assets} local assets.`);
