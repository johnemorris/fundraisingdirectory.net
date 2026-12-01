# Local fundraising discovery

Production release — November 30, 2026: Local Fundraising Phase 1, the Wake County pilot, centralized branding (84/84 hosted logos), and the approved stacked local-card presentation are released through the main-branch Cloudflare Workers Builds workflow. Approved staging runtime: `b38fcc76`; final visual report: `a928858`. This release preserves the documented participation distinctions, source limitations, six logo-usage review items and pending referral eligibility decisions.

Phase 1, November 28, 2026. See the preserved inputs in `docs/research/local-fundraising/` and the candidate-by-candidate publication ledger in `docs/local-fundraising-import.json`.

## December 2026 staging expansion

The December release reuses both completed research reports in `docs/research/december-2026/`; its [publication ledger](releases/december-2026/opportunity-ledger.json) accounts for all 67 leads and all 20 potential new identities. Sixteen providers and 56 locations are added; four identities and 11 location leads remain held. Existing provider/program IDs, 55 location records and branding records are preserved.

Current inventory: **100 providers, 135 programs, 111 geographic records (106 storefronts and five unresolved operators)**. Sixty-three storefronts have participation or shopping/redemption evidence; 60 are mapped; 43 require local confirmation. No exclusive territory is inferred. The new 56 records include 19 confirmed storefronts, 35 dependent storefronts and two unresolved operators. The sample favors Durham for further development; its held Bulls lead is not counted as a published storefront.

ZIP coverage messaging names Wake (37183), Johnston (37101), Franklin (37069), Durham (37063) and Orange (37135), centrally in `src/data/localMarkets.ts`. Geographic matches continue across county boundaries. The substantive Wake hub is scoped to its Wake research market; no additional county hubs are published. Incomplete coverage and franchise-dependent participation remain visible.

The November figures below are historical pilot snapshots, not current release totals. See [December release notes](releases/december-2026/README.md) for reconciliation, validation and staging status.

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

## Optional pilot city shortcuts

`src/data/localCities.ts` centrally records 20 pilot-supported municipalities, county grouping, municipal civic-center ZIP evidence and supporting location IDs. `PilotCitySelector.astro` and `pilotCitySelector.ts` are shared by homepage and discovery forms. ZIP remains authoritative: exact central-ZIP matches synchronize the native selector, other manual ZIPs clear it, and choosing a city fills ZIP without submitting or changing radius. Reload and Back/Forward derive city from ZIP rather than a second query parameter. Raleigh’s optional central shortcut is 27601; the independent 27610 / 50-mile defaults are preserved. City and county borders are not inferred from ZIP membership. See [FDIR-20261201-ANTI-01](releases/FDIR-20261201-ANTI-01/README.md) for evidence, behavior and validation.

### Branded city and business selectors

The city and business-location controls share `src/lib/selectionControl.ts` and the component-scoped `src/styles/_selection-control.scss` mixin. City menus offer grouped city/ZIP filtering in an opaque, viewport-bounded popover; existing business menus retain select-only combobox interaction through `locationSelector.ts`. The native city select is a hidden backing value after enhancement, while no-JavaScript visitors retain the existing manual ZIP/radius flow. ZIP/history synchronization stays in `pilotCitySelector.ts`; no city mappings or geographic matching rules changed. See [FDIR-20261201-ANTI-02](releases/FDIR-20261201-ANTI-02/README.md) for keyboard semantics, regression results and screenshots.

## Geographic reference and performance

Locally hosted federal Census data was chosen over a licensed ZIP vendor, paid geocoder or runtime service:

- [2025 ZCTA Gazetteer](https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_zcta_national.zip): representative points, not postal delivery boundaries.
- [2020 ZCTA/county intersections](https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt): handles areas that intersect multiple counties.
- [Census ZCTA explanation](https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html): ZCTAs do not cover every postal ZIP.

The federal geographic data is public domain; no commercial USPS ZIP table is redistributed. The manifest records original URLs, vintage, retrieval date and archive hashes. There are **33,791 ZCTAs in 896 three-digit prefix assets**, **1,491,693 raw bytes total**, **1,629-byte median / 4,047-byte largest chunk**. The client downloads one prefix on submission, not the full table. The current program/location JSON is **190,033 bytes before compression**. At pilot scale, direct matching is simpler than a spatial service; a regression test runs 1,000 matching operations within a generous two-second limit.

The relationship table identifies **41 ZCTAs intersecting Wake County**; this is not a count of all Wake postal ZIPs. PO Box, new, unique and other valid postal codes can be absent. Leading zeros are preserved. Unknown ZIPs retain a useful national fallback; outside-market searches disclose incomplete local coverage. Puerto Rico reference points are included, but US national offers are not automatically assumed applicable there. Radius is measured from an area representative point, not a house or driving route. No device geolocation is requested.

The initial seven-storefront seed has been enriched to **55 geographic records: 52 storefronts and three unresolved mobile operators**. Forty-four storefronts have participation or shopping/redemption evidence; 43 have usable coordinates. Eight storefronts remain location-dependent. One confirmed Smithfield’s address has no reliable Census match and is omitted from radius results. Jeremiah’s Wake Forest and Wendell Falls coordinates come from the public locator embedded by the official brand page, replacing the earlier ambiguous Rogers Road match. No map API is called at runtime.

The current geographic evidence supports **15 distinct programs across 12 brands and four business categories**. A physical location can reference `additional_program_ids`; these must belong to the same provider, and a local terms override cannot span formats. `participation_basis` distinguishes a booking-directory listing, a location’s own program page and shopping/card redemption. Redemption is not permission to host a Spirit Night. No exclusive Kona ZIP boundaries have been inferred.

The original 44-row import ledger remains a historical record. The current [coverage reconciliation](../reports/local-fundraising-coverage-review-2026-11.json) separately records every original candidate, all 18 source-alert dispositions and subsequent corrections. Harris Teeter’s legacy school-linking model is uncertain/noindex and excluded from active recommendations; the current official destination describes corporate-selected round-up campaigns. Noodles’ current Fundraiser Night rate is 20%; its unsupported legacy voucher format is excluded from Finder/local results. Lowes Foods Club Cash is a separate, sourced gift-card resale format; Cart 2 Class uses linked Brown Bag purchases. Whole-provider factual verification dates were not automatically advanced.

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

Validation checks schemas, evidence, dates, provider/program/location IDs, source references and duplicate brand domains/slugs. Publication now appends safely to existing location files. Identical IDs are idempotent retries; changed IDs, repeated batch IDs, same-provider normalized address aliases and duplicate brand identities fail validation. The importer preserves existing rows and document metadata, locks cooperating writes, stages sibling files, checks original contents before replacement and rolls back completed writes after an ordinary write failure. This is not a transactional database guarantee across process crashes; a stale lock requires investigation. `--dry-run` is explicit and also the default. Exact provider retries are allowed; changed canonical providers are refused. Add existing-brand program changes through the existing provider intake review/publish workflow; do not create another provider to evade the guard. No self-service local submission form is claimed in Phase 1.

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

The official [Panda Express fundraiser page](https://community.pandaexpress.com/fundraisers) supports the ordinary Neighborhood/Virtual formats (20% / 28% in the researched source). The supplied research additionally describes a Community Ambassador referral boost for first-time organizations. The current official fundraiser overview, FAQ and legal link were reviewed again. Primary terms establishing the claimed Ambassador offer itself, **this directory’s eligibility, enrollment criteria, attribution, compensation or permission to publish referral links were not obtained**; automated access is also blocked/script-only. Ordinary 20%/28% proceeds to an approved organization are not evidence of publisher commission. The research's +5-point boost is retained as an investigation lead, not a published guaranteed offer. No Ambassador enrollment or referral URL was added. Owner follow-up with Panda is required before any affiliate claim.

Texas Roadhouse organization gift-card links are not evidence of directory commissions. Kendra Scott and Barnes & Noble retail affiliate possibilities are separate from their fundraising programs; current publisher eligibility and permissions remain unconfirmed. All newly imported records have no asserted affiliate relationship and no unapproved affiliate links. No outreach or account enrollment was performed.

## SEO, privacy and operating cost

`/providers/local/` is always `noindex, follow` with a fixed base canonical, including arbitrary ZIP/radius parameters. Only the substantive `/local/wake-county-nc/` pilot hub is indexable and in the sitemap. Its visible canonical-brand table grounds the ItemList; there are no fabricated LocalBusiness pins, ratings, ZIP pages or search-result schema. Existing 15 published guides, 22 noindexed discovery placeholders, canonical legacy routes and redirect rules are preserved.

The homepage, provider navigation, directory and optional Finder location step link to local discovery. Existing Finder filtering, relevance and URL state remain intact. A no-JavaScript visitor gets national links and the server-rendered pilot table/location evidence without implied ZIP results.

No incremental paid infrastructure is required. Assets and computation use existing static hosting/browser resources; existing hosting quotas still apply. ZIP state is in the URL and same-origin asset request, so ordinary server logs and existing consent-controlled analytics policies still apply; there is no new third-party mapping or geolocation transmission. Do not describe ZIP entry as secret or anonymous. Monitoring runs consume normal network/build resources but need no paid API.


## Search presentation and branding

Owner-directed refinements use the shared `src/data/localPilot.ts` defaults (27610 / 50 miles), preserving explicit parameters and Enter submission. Local results render one card per canonical business, with program/location selectors; the selected location controls address/Maps link, approximate ZIP-area distance, terms, eligibility, participation, booking URL and last-checked date. Selecting an unconfirmed location moves the card to the location-dependent group. National formats remain distinct, and no participation is inferred from a logo or an address. Source evidence and factual verification dates are unchanged. Google Maps is an ordinary outbound address link, not an embedded service or a search-time network request.

Brand identities, reviewed assets, usage classifications and acquisition/validation workflow are documented in [provider-branding.md](provider-branding.md). Provider, program and location records share canonical business branding without asset copies. All 84 authentic marks are integrated under the recorded editorial decisions. Actual load failures use category icons, never missing-logo text. Six explicit usage conditions remain a separate owner-review list, independent of asset availability.

Location controls are site-styled select-only comboboxes with bounded, scrolling listboxes. Arrow keys/Home/End and typing move the active choice without committing; Enter/Space or a pointer choice commits, Escape cancels and Tab closes normally. Concise city/street labels and separate distances do not replace the full linked address below. Full local conditions and sources remain in disclosures; compact financial labels do not change the underlying facts.

Homepage and Finder links use `#local-results` to request a results handoff. Matching completes before focusing/scrolling the first populated group. Direct navigation without that fragment retains the introduction and search controls. Invalid explicit ZIPs focus the input/error rather than substituting pilot defaults. Search submissions and category filters add history entries; Back/Forward rebuild state from the URL. The category filter uses the shared canonical brand category and stays noindex under the existing search canonical. Generic coverage disclosure is consolidated in the navy pilot notice; per-location participation warnings remain visible.

## Staging release procedure

A separate `fundraisingdirectory-net-staging` Worker is configured under `env.staging`, with no production routes or data bindings. Build with `STATUS_LOCATION=preview` so analytics is inactive, then use the project-local `wrangler deploy --env staging` after the requested validation and commit. The staging URL is public. Its environment-only `STAGING_NOINDEX` wrapper sets `X-Robots-Tag` on pages, redirects and errors, and serves a disallowing robots file; production responses retain their existing behavior. Compatibility settings remain aligned with the existing project, and staging-only logs/traces are sampled at 10%. Rebuild and approve production separately; never promote by omitting the environment flag.

## Production release and verification

Production releases merge the owner-approved feature into up-to-date `main`, then push `origin/main`; the existing Cloudflare Workers Builds integration performs the production build/deploy. Check the GitHub Workers Builds result and the live `/status` SHA/environment before marking the release GO. Build with production metadata and the existing public analytics measurement ID. Production must omit `/branding-review/`, retain the package-version/short-SHA footer, and serve the established robots/sitemap/canonical dispositions.

Read-only live verification scripts require `ALLOW_PRODUCTION_QA=1` and the exact canonical origin. Run `scripts/release-verify.mjs` with the expected full commit SHA to verify all 84 business profiles, 85 asset checksums and the exact local program/location payload. Browser checks decline analytics except in the intercepted consent test; form submission is intercepted and sends no email. Keep the prior Cloudflare production version as the rollback target until live checks pass. No migration, paid map service or new data binding is involved.
