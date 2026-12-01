# Local Discovery UX and provider branding — staging review

November 28, 2026. Branch: `codex/local-fundraising-phase1`. Baseline: `3f7357d4` (report) / `fef63f7d` (previous staged application). **Deployed implementation: `223dde0e13125c23c6ed67f171e375ab1ab01a14`.** Implementation commits: `fe8e1c2` (branding/UX) and `223dde0` (shared Finder/hub defaults). Subsequent evidence/report changes do not alter the application.

**[Review staging](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/)** · [Homepage](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/) · [Wake hub](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/local/wake-county-nc/)

## Delivered

- Homepage Local Fundraising Discovery section now immediately follows the existing general Finder, with a ZIP form and CTA. Local Fundraising has a direct primary/mobile navigation link and its own correct active state.
- Shared pilot configuration defaults to **27610 / 50 miles**. Explicit ZIP/radius values, invalid explicit values and unrelated query parameters are preserved. Enter submits immediately. A prominent notice explains incomplete Wake coverage, planned expansion and the existing business suggestion/intake route.
- Results use **one card per business** with program and location selectors. The initial choice prioritizes the nearest confirmed eligible location, then researched location leads; national formats take precedence over generic unconfirmed booking portals. A location change updates address/Maps link, approximate ZIP-area distance, local terms, eligibility, participation, scheduling, booking URL and last-checked date. An unconfirmed selection moves the card to the location-dependent section with focus retained. Program formats keep separate terms.
- Card headers use shared branding, full-width business names, financial summaries, detailed conditions in a native disclosure and aligned CTAs. Material participation/date warnings remain visible; the bottom uses a subtle **Last checked** date. Maps links encode sourced addresses; there is no map embed, tracking integration or distance inferred for unresolved territories. A single explanation describes centroid-based straight-line distances.

## Branding architecture and coverage

`identity.brand_id` links each provider to one canonical business record in `src/data/branding/catalog.json`. Programs and locations inherit that identity. `BrandLogo.astro` replaces the unused ProviderLogo component and owns aspect ratio, dimensions, light/dark backing, accessible alt treatment and missing/failed-image fallbacks. Primary, compact, light and dark variants and source-backed optional colors are supported without duplicating files.

Integration covers local cards, provider directory/category cards, profiles, homepage featured/seasonal providers, Finder, comparison and global search. Interactive surfaces clone server-rendered BrandLogo templates; branding does not enter Finder scoring. Existing illustrative photography remains separate. The legacy nullable logo field remains schema-compatible and is no longer rendered.

| Inventory | Before | After |
| --- | ---: | ---: |
| Canonical branding links/catalog records | 0 | 84 |
| Businesses with reviewed hosted logos | 0 | 1 |
| Hosted authentic logo variants | 0 | 2 |
| Businesses using fallbacks | 84 | 83: 82 pending, 1 restricted |
| Pilot businesses with hosted logos | 0 / 36 | 1 / 36 |

Culver’s unaltered blue and white signature PNGs came from its [official media archive](https://www.culvers.com/media/media-assets), which supplies approved media assets. Its supplied usage PDF was inspected visually. The chosen artwork has **no tagline**; visible-pixel browser measurements check its 0.75 × 0.35-inch minimum and 0.25-inch clearspace at CSS 96 dpi, including the original transparent margins. No recoloring, distortion or fabricated compact variant was introduced.

Missing assets are deliberate, documented gaps: [Chuck E. Cheese restricts reuse](https://www.chuckecheese.com/copyright-and-trademarks/); Chipotle's media kit requires registration; Givebutter's linked kit required sign-in; Panera's business art was not retrievable from the public press bank and its brand portal is private. Header artwork alone was not treated as permission. Other pilot brands remain pending targeted official asset/usage review. No third-party logo service, hotlink, account enrollment, outreach or invented palette was used.

[Branding operating guide](../docs/provider-branding.md): acquisition, provenance/usage review, local candidate ingestion with dry-run default, overwrite guards, schema/reference checks, file-size/dimension/checksum checks and SVG safety validation. `npm run branding:validate` is part of every build. Asset review dates never update fundraising factual verification dates.

## Geographic and financial integrity

Geographic inventory is unchanged: **55 records (52 storefronts / 3 unresolved mobile operators), 44 confirmed participation/redemption records, 43 confirmed coordinate-backed stores, 8 location-dependent storefronts; 15 supported programs across 12 brands and four categories.** The active pilot still has 36 brands / 46 programs; 18 separately eligible national formats remain available. No exclusive territory boundary or local participation was inferred. Original research, source alert dispositions and prior referral limitations remain preserved.

Financial rows use existing normalized sourced data, including provider/program inheritance and location-only overrides. Unknown terms stay unknown, different models remain labeled and dated offers retain runtime upcoming/active/expired warnings. Raleigh's 20% Sky Zone terms do not transfer to Apex. No provider/program/location factual verification dates or economics changed.

## Validation and staging receipt

- **153 unit/integration tests pass**, including branding provenance/references, unsafe/changed assets, missing/restricted variants, default/query behavior, one-business grouping, local terms/eligibility isolation and Maps encoding. Branding CLI dry run and overwrite-refusal checks also pass, with the catalog verified unchanged.
- Production-mode build with intercepted synthetic analytics and preview build pass. Existing browser regressions pass **23 viewport/date observations** covering Finder, comparison, search, filters, intake, GA4 consent, Panera boundaries, legacy pages and no-JS behavior.
- Local and actual staging browser suites each pass **38 viewport observations and 15 ZIP scenarios**: Wake Forest, Rolesville, Raleigh, Cary, Apex, Garner, Knightdale, Zebulon, Wendell, Holly Springs, adjacent Durham/Johnston, out-of-market New York and unsupported ZIPs. Invalid explicit parameters and temporary lookup failure are also checked. New checks cover Enter/defaults, unrelated URL state, unique business cards, program/location switching, native labels, visible selector targets, focus retention and failed-logo fallbacks. Layouts tested at 390, 820, 1280 and 1440 pixels; no page errors or horizontal overflow.
- SEO release/output and Worker checks pass: **139 built pages, 112 indexable sitemap URLs, 15 published guides, 22 noindexed placeholders, 39 legacy routes / 78 direct 301 variants, 156 JSON-LD graphs and 522 local asset references**. Arbitrary local search combinations remain noindex with a fixed canonical; the substantive Wake hub remains the only indexed geographic page.
- Staging Worker version **`e8c05197-0a03-43dc-8c24-b8b056d0637f`**, `/status` **`223dde0e` / preview**, footer **`0.0.1.223dde0e`**. Analytics inactive. Staging noindex headers, disallowing robots, fixed production canonicals, redirects and genuine 404s verified. Production deployment metadata compared equal before/after; **production was untouched**. [Receipt](local-branding-staging-receipt-2026-11.json).

[Local QA](local-branding-qa/results.json) · [Existing regression QA](local-branding-regression-qa/results.json) · [Staging QA](local-branding-staging-qa/results.json) · [Visible logo sizing](local-branding-staging-qa/brand-size-check.json)

Screenshots: [Homepage Local section](local-branding-staging-qa/home-local-entry.png), [desktop result cards](local-branding-staging-qa/desktop-result-cards.png), [mobile search](local-branding-staging-qa/390-providers-local.png), [mobile branded card](local-branding-staging-qa/mobile-branded-card.png), [desktop branded card](local-branding-staging-qa/desktop-branded-card.png).

## Costs, limits and recommendation

No dependencies, lockfile changes, paid services or additional accounts. Two logos total **72,567 bytes**; the local index is **180,267 bytes / 29,134 bytes gzip**. Existing locally hosted Census chunks and client matching remain unchanged. Existing Cloudflare hosting/logging quotas apply; Maps receives an address only if a visitor follows its outbound link.

**Ready for owner staging review; no production promotion performed.** Remaining priorities: (1) obtain reusable official marks for the other geographically supported brands, beginning with the remaining 11 of the 12-brand core; (2) continue source-backed location/territory expansion and operator participation checks; (3) resolve Panda publisher referral eligibility/compensation through authoritative terms before any referral claim/link. Logo absence is not a release blocker under the owner's scope. ZIP coverage remains incomplete, valid non-ZCTA postal codes may be unsupported, and physical participation still requires event approval. No formal screen-reader certification is claimed by the native-control/browser checks.

After owner acceptance, rebuild the approved application SHA with production settings and run the established release gate under separate authorization. Do not promote the analytics-inactive staging artifact directly. The feature branch is committed; main, unrelated worktrees and the existing stash are preserved.
