import { z } from 'astro/zod';
import { localDateSchema, schedulingSchema, bookingUrlSchema } from './localMetadata.ts';
import { programEconomicsSchema, type CanonicalProvider } from './providerSchema.ts';
export const localSourceSchema = z.object({
  url: z.string().url(), title: z.string().min(1), checked_at: localDateSchema,
  supports: z.array(z.enum(['identity', 'participation', 'geography', 'terms', 'booking'])).min(1),
});
const base = {
  id: z.string().regex(/^loc_[a-z0-9_]+$/), provider_slug: z.string().regex(/^[a-z0-9-]+$/), program_id: z.string().regex(/^prog_\d{6}$/),
  name: z.string().min(1),
  participation: z.enum(['confirmed', 'location-dependent', 'not-participating', 'closed', 'unverified']),
  sources: z.array(localSourceSchema).min(1),
  market: z.string().regex(/^[a-z0-9-]+$/),
  verified_at: localDateSchema,
  booking_url: bookingUrlSchema,
  notes: z.string().min(1),
  local_terms_override: z.object({ economics: programEconomicsSchema.optional(), scheduling: schedulingSchema.optional(), notes: z.array(z.string().min(1)) }).optional(),
};
export const locationSchema = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('storefront'), address: z.string().min(1), city: z.string().min(1), state: z.string().regex(/^[A-Z]{2}$/), zip: z.string().regex(/^\d{5}$/),
    coordinates: z.object({ lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180), precision: z.enum(['official-point', 'census-address-match']), source_url: z.string().url(), checked_at: localDateSchema }).optional() }),
  z.object({ ...base, kind: z.literal('territory'), area: z.object({ type: z.enum(['zip-list', 'county-list', 'unresolved']), zips: z.array(z.string().regex(/^\d{5}$/)).default([]), counties: z.array(z.string().regex(/^\d{5}$/)).default([]), notes: z.string().min(1) }) }),
]).superRefine((location, ctx) => {
  if (location.participation === 'confirmed' && !location.sources.some(s => s.supports.includes('participation'))) ctx.addIssue({ code: 'custom', message: 'Confirmed participation requires participation evidence' });
  if (location.local_terms_override && !location.sources.some(s => s.supports.includes('terms'))) ctx.addIssue({ code: 'custom', message: 'Terms overrides require local terms evidence' });
  if (location.kind === 'territory' && ((location.area.type === 'zip-list' && !location.area.zips.length) || (location.area.type === 'county-list' && !location.area.counties.length))) ctx.addIssue({ code: 'custom', message: 'Defined territory requires explicit geography' });
});
export type LocalLocation = z.infer<typeof locationSchema>;
export function validateLocalReferences(providers: CanonicalProvider[], locations: LocalLocation[]) {
  const ids = new Set<string>(); const brands = new Set<string>(); const providerIds = new Set<string>(); const programIds = new Set<string>();
  for (const provider of providers) {
    if (brands.has(provider.identity.slug) || providerIds.has(provider.meta.id)) throw new Error('Duplicate provider identity');
    brands.add(provider.identity.slug); providerIds.add(provider.meta.id);
    const sourceIds = new Set(provider.verification.sources.map(s => s.id));
    for (const program of provider.programs) {
      if (programIds.has(program.id)) throw new Error('Duplicate program ID');
      programIds.add(program.id);
      if (program.local_discovery?.source_ids.some(id => !sourceIds.has(id))) throw new Error(`Unknown source reference: ${provider.identity.slug}`);
    }
  }
  for (const raw of locations) {
    const location = locationSchema.parse(raw);
    if (ids.has(location.id)) throw new Error('Duplicate location ID'); ids.add(location.id);
    const provider = providers.find(p => p.identity.slug === location.provider_slug);
    const program = provider?.programs.find(p => p.id === location.program_id);
    if (!program?.local_discovery) throw new Error(`Unknown local provider/program: ${location.id}`);
    if (program.local_discovery.program_status === 'unverified' && location.participation === 'confirmed') throw new Error('Unverified program cannot have confirmed opportunity');
  }
}
