/**
 * Canonical internal destination for every provider placement.
 * Organic, featured, sponsored, affiliate, and editorial entry points must all
 * resolve here; placement state changes labeling, never the factual profile URL.
 */
export function providerProfilePath(slug: string) {
  return `/providers/${slug}/`;
}

export type ProviderAffiliationType = "none" | "affiliate" | "sponsor" | "partner" | "owned";

export function providerOutboundRel(affiliationType: ProviderAffiliationType) {
  const paidRelationship = affiliationType === "affiliate" || affiliationType === "sponsor";
  return `noopener noreferrer${paidRelationship ? " sponsored" : ""}`;
}

/** Approved destinations are opt-in and never affect editorial relevance or scoring. */
export function providerOutboundDestination(provider: {
  identity: { website: string; fundraising_url: string | null };
  affiliation: { type: ProviderAffiliationType; disclosure_required: boolean };
  commercial_research: { affiliate_status: string; approved_destination_url: string | null };
}) {
  const approved = provider.commercial_research.affiliate_status === 'approved'
    && provider.affiliation.type === 'affiliate' && provider.affiliation.disclosure_required;
  const destination = approved ? provider.commercial_research.approved_destination_url : null;
  if (destination && new URL(destination).protocol === 'https:') return destination;
  return provider.identity.fundraising_url ?? provider.identity.website;
}
