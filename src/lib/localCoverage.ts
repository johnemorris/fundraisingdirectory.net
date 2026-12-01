import type { LocalIndex } from './localMatching.ts';

/** Count programs once, even when several branches offer the same format. */
export function summarizeLocalCoverage(index: LocalIndex) {
  const stores=index.locations.filter(location=>location.kind==='storefront');
  const confirmed=stores.filter(location=>location.participation==='confirmed');
  const mapped=confirmed.filter(location=>location.coordinates);
  const supportedIds=new Set(mapped.flatMap(location=>[location.program_id,...(location.additional_program_ids??[])]));
  const supportedPrograms=index.programs.filter(program=>supportedIds.has(program.programId)&&!program.national);
  return {
    locations:index.locations.length,
    storefronts:stores.length,
    confirmedStorefronts:confirmed.length,
    mappedConfirmedStorefronts:mapped.length,
    dependentStorefronts:stores.filter(location=>location.participation==='location-dependent').length,
    unresolvedOperators:index.locations.filter(location=>location.kind==='territory'&&location.area.type==='unresolved').length,
    verifiedTerritories:index.locations.filter(location=>location.kind==='territory'&&location.area.type!=='unresolved'&&location.participation==='confirmed').length,
    supportedPrograms,
    supportedBrands:new Set(supportedPrograms.map(program=>program.providerSlug)).size,
  };
}
