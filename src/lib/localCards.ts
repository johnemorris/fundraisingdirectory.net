import type { LocalResult } from './localMatching.ts';
export type LocalSection = 'nearby' | 'dependent' | 'national' | 'inKind';
export type LocalChoice = LocalResult & { section: LocalSection };
export function groupLocalCards(results: Record<LocalSection, LocalResult[]>) {
  const brands = new Map<string, LocalChoice[]>();
  for (const section of ['nearby','dependent','national','inKind'] as const) for (const result of results[section]) {
    const choices = brands.get(result.program.providerSlug) ?? [];
    choices.push({...result, section}); brands.set(result.program.providerSlug, choices);
  }
  // Matching orders confirmed locations by distance, ahead of research leads.
  const rank = (choice:LocalChoice) => choice.section==='nearby'?0:choice.section==='dependent'&&choice.location?1:choice.section==='national'?2:choice.section==='inKind'?3:4;
  return [...brands.values()].map(choices => choices.sort((a,b)=>rank(a)-rank(b)||(a.distance??Infinity)-(b.distance??Infinity)));
}
export function mapsAddress(choice: LocalChoice) {
  const location = choice.location;
  return location?.kind === 'storefront' ? `${location.address}, ${location.city}, ${location.state} ${location.zip}` : null;
}
export function mapsUrl(choice: LocalChoice) {
  const address = mapsAddress(choice);
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
}
export function localCardState(choice: LocalChoice) {
  const {program,location} = choice;
  return {
    address: mapsAddress(choice), mapsUrl: mapsUrl(choice), distance: choice.distance,
    status: location?.participation ?? program.local?.program_status ?? 'national',
    booking: location?.booking_url ?? program.local?.booking_url ?? program.href,
    checked: location?.verified_at ?? program.verified,
    // Never borrow terms or requirements from a sibling location or program.
    terms: location?.local_terms_override?.economics ? program.locationTerms?.[location.id] ?? [] : program.terms ?? [],
    eligibility: location?.local_terms_override?.requirements ? program.locationEligibility?.[location.id] ?? [] : program.eligibility ?? [],
    scheduling: location?.local_terms_override?.scheduling ?? program.local?.scheduling,
  };
}
