# Local Fundraising Discovery — Research & Architecture Investigation

**Investigation Date:** 2026-11-26  
**Pilot Market:** Wake County, North Carolina  
**Status:** Research & architecture complete; no application code or production provider files modified.

---

## Deliverables

1. **[wake-county-candidates.json](./wake-county-candidates.json)** — Structured inventory of **44 candidate businesses** in Wake County, NC across all 7 categories (National Restaurant Chains, Regional Restaurant Chains including **Smithfield's Chicken 'N Bar-B-Q**, Independent Restaurants, Retailers, Entertainment & Recreation Venues, Local Service Businesses, and Other Community Businesses), distinguishing confirmed, location-dependent, in-kind/corporate-only, and unverified candidates.
2. **[wake-county-market-research.md](./wake-county-market-research.md)** — Market analysis, category breakdown, **Smithfield's Chicken 'N Bar-B-Q** deep dive, franchise divergence caveats, and affiliate/referral findings.
3. **[architecture-recommendation.md](./architecture-recommendation.md)** — Review of `providerSchema.ts` v2, modular brand-vs-location schema extension (zero provider duplication), ZIP/radius discovery design on Cloudflare Workers + ZCTA centroids, `$0/month` operating cost model, automated source re-verification, anti-thin-page SEO strategy, and a 3-phase implementation roadmap.

---

## Key Takeaways

- **Do not duplicate provider YAML records per store.** Keep one canonical `Provider` YAML per brand and attach physical storefronts / ZIP territories in a separate `locations/<provider-slug>.json` dataset keyed by `provider_slug` and `program_id`.
- **Never assume all franchise locations participate.** Wake County research directly proved same-county divergence (e.g., `Sky Zone Raleigh` vs `Sky Zone Apex`, `Chick-fil-A` operators, `Texas Roadhouse` Managing Partners) and negative confirmations (`Biscuitville` does food donations only, no cash spirit nights).
- **Zero-cost nationwide ZIP + radius lookup:** Public-domain US Census ZCTA centroids partitioned by 3-digit ZIP prefix (`1–4 KB` per prefix) + Haversine distance in a Cloudflare Worker route (`/api/local`) delivers `<15 ms` matching at `$0` external API cost.
- **Deliver value before nationwide scale:** Launch a quality-gated Wake County pilot hub (`/local/wake-county-nc/`) with ~15 confirmed programs and ZIP/radius filtering in Phase 1, avoiding thin programmatic pages for 30,000+ ZIP codes.
