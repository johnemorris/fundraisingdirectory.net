import { z } from 'astro/zod';
import { localDateSchema } from './localMetadata.ts';
const provenance = z.object({ url: z.string().url(), checked_at: localDateSchema, notes: z.string().min(1) });
export const brandAssetSchema = z.object({
  path: z.string().regex(/^\/brands\/brand-[a-z0-9-]+\/[a-z0-9-]+\.(svg|png|webp)$/),
  width: z.number().finite().positive(), height: z.number().finite().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/), source: provenance,
  surface: z.enum(['light', 'dark']),
  acquired_at: localDateSchema.optional(),
  original_sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  optimization: z.object({method:z.string().min(1),original_bytes:z.number().int().positive(),output_bytes:z.number().int().positive()}).optional(),
});
export const brandSchema = z.object({
  id: z.string().regex(/^brand-[a-z0-9-]+$/), name: z.string().min(1),
  category: z.enum(['dining','retail','recreation','services','fundraising']).default('fundraising'),
  variants: z.object({ primary: brandAssetSchema.optional(), compact: brandAssetSchema.optional(), light: brandAssetSchema.optional(), dark: brandAssetSchema.optional() }),
  colors: z.array(z.object({ value: z.string().regex(/^#[a-fA-F0-9]{6}$/), role: z.string().min(1), source: provenance })),
  usage: z.object({ status: z.enum(['editorial-media', 'editorial-identification', 'permission-recorded', 'pending', 'restricted']), basis: z.array(provenance), restrictions: z.string().min(1) }),
}).superRefine((brand, ctx) => {
  if (Object.keys(brand.variants).length && (!['editorial-media', 'editorial-identification', 'permission-recorded'].includes(brand.usage.status) || !brand.usage.basis.length)) ctx.addIssue({ code: 'custom', message: 'Published assets require a reviewed usage basis' });
});
export type BrandRecord = z.infer<typeof brandSchema>;
