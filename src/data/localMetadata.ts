import { z } from 'astro/zod';
export const bookingUrlSchema = z.string().url().refine(value => ['https:', 'mailto:'].includes(new URL(value).protocol), 'Use an HTTPS booking page or email link');
const monthDay = z.string().regex(/^\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`2000-${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(5,10)===value;
}, 'Invalid recurring date');
export const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, 'Invalid date');
export const schedulingSchema = z.object({
  booking: z.enum(['required', 'optional', 'unknown']),
  days: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])).default([]),
  time_blocks: z.array(z.string().min(1)).default([]),
  lead_days: z.number().int().nonnegative().optional(),
  frequency_limit: z.string().min(1).optional(),
  notes: z.string().min(1),
});
export const localDiscoverySchema = z.object({
  participation_model: z.enum(['corporate-standardized', 'franchise-location-verified', 'territory-service-area', 'regional-store-network', 'in-kind-or-corporate-only', 'unverified-local-candidate']),
  program_status: z.enum(['confirmed', 'location-dependent', 'in-kind-only', 'unverified']),
  reach: z.enum(['location', 'territory', 'national-online', 'national-network', 'regional-network']),
  markets: z.array(z.string().regex(/^[a-z0-9-]+$/)),
  booking_url: bookingUrlSchema,
  scheduling: schedulingSchema,
  seasonal: z.object({
    start: monthDay, end: monthDay,
  }).optional(),
  seasonal_notes: z.string().min(1),
  participation_notes: z.string().min(1),
  source_ids: z.array(z.string().regex(/^src_\d{6}$/)).min(1),
  research_id: z.string().min(1).optional(),
});
export type LocalDiscovery = z.infer<typeof localDiscoverySchema>;
