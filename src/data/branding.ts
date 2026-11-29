import catalog from './branding/catalog.json' with { type: 'json' };
import { brandSchema } from './brandSchema.ts';
export const brands = catalog.map(record => brandSchema.parse(record));
export const brandsById = new Map(brands.map(brand => [brand.id, brand]));
export function brandAsset(id?: string, variant: 'primary' | 'compact' | 'light' | 'dark' = 'primary') {
  const brand = id ? brandsById.get(id) : undefined;
  if (!brand || !['editorial-media', 'editorial-identification', 'permission-recorded'].includes(brand.usage.status)) return undefined;
  return brand.variants[variant] ?? brand.variants.primary ?? brand.variants.dark ?? brand.variants.light;
}
