# Local fundraising discovery

Phase 1, November 28, 2026. See the preserved inputs in `docs/research/local-fundraising/` and the candidate-by-candidate publication ledger in `docs/local-fundraising-import.json`.

## Architecture and publication rules

The existing static Astro provider collection remains authoritative: one YAML provider per brand, with distinct program IDs for formats with different terms. Optional `program.local_discovery` metadata is backward compatible. It records participation model, program status, reach, researched markets, booking URL, scheduling, recurring seasonal restrictions, source references and research ID. Existing provider intake preserves these fields.

`src/content/locations/<brand>.json` contains separately validated storefront or territory entities. Each references its owning provider slug and program ID. Addresses, participation evidence, verification dates, booking instructions and local terms overrides belong here. A location-specific percentage or schedule never changes another location's program. Coordinates require provenance and precision; an address does not require coordinates. A territory has explicit ZIPs/counties or is explicitly unresolved. Never infer an exclusive territory from a business name or a geocoded office.

The shared schemas are `src/data/localMetadata.ts` and `localRecords.ts`; cross-reference validation runs during catalog generation and every production build. `src/data/localCatalog.ts` produces a small browser index; `src/lib/localMatching.ts` is the pure matching layer. No database, API route, map SDK or new package is required.

The UI distinguishes:

- **Confirmed nearby:** sourced participating storefronts within the selected straight-line radius, or a confirmed operator with an explicitly matching published territory.
- **Location-dependent:** nearby addresses without participation confirmation, relevant brand booking portals and researched mobile operators with unresolved boundaries. A brand-level program is not a participating-store claim.
- **National/online:** programs with supporting national and online metadata. National restaurant networks remain location-dependent; they do not become confirmed local opportunities.
- **In-kind:** support that is not cash fundraising. Unverified candidates, closed records and nonparticipating locations do not enter confirmed results.

The initial market is Wake County (FIPS 37183). Generic regional suggestions are conservative: the research import scopes them to NC rather than inventing a full multistate footprint. Adding a market requires reviewed content, state/market applicability and an editorial hub decision. Location radius matching and explicit ZIP/county territory matching are reusable across markets and do not depend on the visitor sharing the provider's home state. County territories match only when every county intersecting the ZCTA is covered; uncertain cross-county areas require manual confirmation.

## Geographic reference and performance

Locally hosted federal Census data was chosen over a licensed ZIP vendor, paid geocoder or runtime service:

- [2025 ZCTA Gazetteer](https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip): representative points, not postal delivery boundaries.
- [2020 ZCTA/county intersections](https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt): handles areas that intersect multiple counties.
- [Census ZCTA explanation](https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html): ZCTAs do not cover every postal ZIP.

The federal geographic data is public domain; no commercial USPS ZIP table is redistributed. The manifest records original URLs, vintage, retrieval date and archive hashes. There are **33,791 ZCTAs in 896 three-digit prefix assets**, **1,491,693 raw bytes total**, **1,629-byte median / 4,047-byte largest chunk**. The client downloads one prefix on submission, not the full table. The current program/location JSON is about **65 KB before compression**. At pilot scale, direct matching is simpler than a spatial service; a regression test runs 1,000 matching operations within a generous two-second limit.

The relationship table identifies **41 ZCTAs intersecting Wake County**; this is not a count of all Wake postal ZIPs. PO Box, new, unique and other valid postal codes can be absent. Leading zeros are preserved. Unknown ZIPs retain a useful national fallback; outside-market searches disclose incomplete local coverage. Puerto Rico reference points are included, but US national offers are not automatically assumed applicable there. Radius is measured from an area representative point, not a house or driving route. No device geolocation is requested.

Seven supplied storefront addresses were retained. Six obtained conservative Census address matches; Jeremiah's was not assigned coordinates because the response matched Rogers Road rather than Rogers Branch Road. This record remains usable as an address requiring confirmation. No speculative locations were generated from brand locators. The two sourced Kona operator records have no guessed ZIP polygons or distance.

Reproduce the static assets from downloaded originals:

```sh
python3 scripts/local-fundraising/prepare-geography.py /path/2025_Gaz_zcta_national.zip /path/tab20_zcta520_county20_natl.txt
```

Inspect the script's argument definitions before changing data vintage. The recorded manifest hashes must match the inputs. Refreshing geographic data does not refresh business verification.

## Ingestion and editorial validation

The research's narrative and metadata totals disagree. The ledger uses the actual 44 candidate rows: 35 new brands, two reused existing brands and seven deferrals. Different program formats produce 45 new programs; the pilot has 37 brands and 47 programs including reused Chipotle/Panera. The supplied four research documents are preserved unchanged.

`scripts/local-fundraising/import-wake.ts` is the reproducible **initial baseline import**, with dry-run default and explicit `--write`. It is intentionally not an update command: rerunning publication after import refuses duplicate brands. It reads the original research, sourced location seed, stored Census responses and narrow publication corrections. Existing records retain their economics and factual verification dates. `publication-corrections.json` documents replacement Jeremiah's/Publix links while keeping failed sources in the audit trail.

For future additions, create a JSON batch with `providers` (complete canonical provider objects) and `locations` (normalized location objects). Empty arrays are allowed. Validate and review it before publication:

```sh
npm run local:intake -- validate /path/batch.json
npm run local:intake -- publish /path/batch.json
# After editorial review, include approval: {approved: true, basis: "source/review rationale"}
npm run local:intake -- publish /path/batch.json --write
npm test
npm run build
```

Validation checks schemas, evidence, dates, provider/program/location IDs, source references and duplicate brand domains/slugs. Publication preflights all destinations and refuses overwrites. Add existing-brand program changes through the existing provider intake review/publish workflow. Add locations to an existing brand's JSON through a reviewed patch when that file already exists; do not create another provider to evade the guard. No self-service local submission form is claimed in Phase 1.

Store only terms supported by sources. Unknown economics stay unknown. Booking restrictions, local overrides and seasonal notes are required editorial considerations. Machine observations and publication timestamps never replace a factual verification date.

## Source monitoring

```sh
npm run local:check-sources -- --output /private/tmp/local-source-review.json
# Deliberate snapshot acceptance after reviewing the output:
npm run local:check-sources -- --accept-baseline --output /private/tmp/local-source-review.json
```

The checker covers source and HTTPS program-booking URLs, uses four concurrent requests, ten-second timeouts and a 1 MiB response limit. It hashes normalized public HTML or PDF bytes, reports changes, broken URLs, blocked/script-only pages and evidence older than 90 days. That threshold is an editorial alert, not a promised review SLA. A 403/429 or changed page hash does not prove program closure. PDF byte changes and dynamic page chrome can create false positives. Reports need human interpretation.

`source-baselines.json` stores machine fingerprints only. The checker **never writes provider/location/source verification dates or factual statuses**, and it does not automatically approve records. No unattended schedule, external account, messaging or deployment is installed; the CLI is ready for a later approved CI cadence. The November 28 machine review is archived in `reports/local-fundraising-source-review-2026-11.json`.

## Referral investigation and limits

The official [Panda Express fundraiser page](https://community.pandaexpress.com/fundraisers) supports the ordinary Neighborhood/Virtual formats (20% / 28% in the researched source). The supplied research additionally describes a Community Ambassador referral boost for first-time organizations. Publicly accessible primary terms establishing **this directory's eligibility, enrollment criteria, attribution, compensation or permission to publish referral links were not obtained**; the portal was blocked/script-only in automated checks. The research's +5-point boost is retained as an investigation lead, not a published guaranteed offer. No Ambassador enrollment or referral URL was added. Owner follow-up with Panda is required before any affiliate claim.

Texas Roadhouse organization gift-card links are not evidence of directory commissions. Kendra Scott and Barnes & Noble retail affiliate possibilities are separate from their fundraising programs; current publisher eligibility and permissions remain unconfirmed. All newly imported records have no asserted affiliate relationship and no unapproved affiliate links. No outreach or account enrollment was performed.

## SEO, privacy and operating cost

`/providers/local/` is always `noindex, follow` with a fixed base canonical, including arbitrary ZIP/radius parameters. Only the substantive `/local/wake-county-nc/` pilot hub is indexable and in the sitemap. Its visible canonical-brand table grounds the ItemList; there are no fabricated LocalBusiness pins, ratings, ZIP pages or search-result schema. Existing 15 published guides, 22 noindexed discovery placeholders, canonical legacy routes and redirect rules are preserved.

The homepage, provider navigation, directory and optional Finder location step link to local discovery. Existing Finder filtering, relevance and URL state remain intact. A no-JavaScript visitor gets national links and the server-rendered pilot table/location evidence without implied ZIP results.

No incremental paid infrastructure is required. Assets and computation use existing static hosting/browser resources; existing hosting quotas still apply. ZIP state is in the URL and same-origin asset request, so ordinary server logs and existing consent-controlled analytics policies still apply; there is no new third-party mapping or geolocation transmission. Do not describe ZIP entry as secret or anonymous. Monitoring runs consume normal network/build resources but need no paid API.
