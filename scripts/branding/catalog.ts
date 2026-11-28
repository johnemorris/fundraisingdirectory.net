import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { brandSchema } from '../../src/data/brandSchema.ts';
export function inspectAsset(bytes: Buffer, path: string) {
  if (bytes.length > 250_000) throw new Error(`Oversized logo: ${path}`);
  if (bytes.length < 24) throw new Error('Truncated logo file');
  if (path.endsWith('.png')) {
    if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('Invalid PNG');
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (!path.endsWith('.svg')) throw new Error('Use reviewed PNG or safe SVG assets');
  const svg = bytes.toString('utf8');
  if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(svg) || /<\s*(script|foreignObject|iframe|image|use)\b|\bon\w+\s*=|\b(?:href|src)\s*=|<!ENTITY|<!DOCTYPE|@import|url\(\s*['"]?(?!#)/i.test(svg)) throw new Error('Unsafe or externally dependent SVG');
  const box = svg.match(/viewBox=["']\s*(-?[\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/);
  if (!box) throw new Error('SVG needs an explicit viewBox');
  return { width: Number(box[3]), height: Number(box[4]) };
}
export async function validateBrands(raw: unknown[], providers: {identity:{slug:string;brand_id?:string}}[], read = (path:string) => readFile(`public${path}`)) {
  const brands = raw.map(record => brandSchema.parse(record));
  if (new Set(brands.map(b => b.id)).size !== brands.length) throw new Error('Duplicate brand ID');
  const ids = new Set(brands.map(b => b.id));
  for (const {identity} of providers) if (!identity.brand_id || !ids.has(identity.brand_id)) throw new Error(`Missing canonical brand: ${identity.slug}`);
  if (new Set(providers.map(p => p.identity.brand_id)).size !== providers.length) throw new Error('Duplicate business/provider records share a brand; reconcile before publication');
  for (const id of ids) if (!providers.some(p => p.identity.brand_id === id)) throw new Error(`Orphan brand: ${id}`);
  const files = new Map<string,string>(); const hashes = new Map<string,string>();
  for (const brand of brands) for (const asset of Object.values(brand.variants)) {
    if (!asset) continue;
    if (!asset.path.startsWith(`/brands/${brand.id}/`)) throw new Error('Asset must belong to canonical brand directory');
    const bytes = await read(asset.path), dimensions = inspectAsset(bytes, asset.path);
    if (dimensions.width !== asset.width || dimensions.height !== asset.height) throw new Error(`Logo dimensions differ: ${asset.path}`);
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (hash !== asset.sha256) throw new Error(`Logo checksum differs: ${asset.path}`);
    if (hashes.has(hash) && hashes.get(hash) !== asset.path) throw new Error('Duplicate logo bytes; reuse a variant path');
    files.set(asset.path, brand.id); hashes.set(hash, asset.path);
  }
  return { brands: brands.length, withAssets: brands.filter(b => Object.keys(b.variants).length).length, assets: files.size };
}
