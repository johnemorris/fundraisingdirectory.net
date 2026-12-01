# FDIR-20261201-ANTI-01 — pilot city search selector

**Staging verified:** runtime SHA `f8f44a92` (`f8f44a92ac0ed6d12b698d3156f3c86b44bea03d`), Worker version `7c540e92-8cc5-4f02-ae8c-2f909e78b38d`.

Review: [Homepage city selector](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/#local-entry-title) · [Local discovery with Durham selected](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27701&radius=25) · [Logo gallery and usage notes](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/branding-review/).

December 1, 2026. Continues the December Growth Release runtime `2e6824d4` on `codex/december-growth-release`; the starting checkout also contains its documentation-only closeout `be2af45`. Scope is this selector, the three outstanding official logos, regression fixes and staging only. Main, production, provider/program facts, geographic participation records and dependencies are unchanged.

## Implemented

- Shared native city selector on the homepage and local discovery form, with five county optgroups and **20 supported municipalities**: 12 Wake, one Durham, two Orange, three Johnston and two Franklin. The 19 current storefront mailing cities are represented, plus Rolesville, whose existing Lowes Foods record has a Raleigh postal address. Municipalities without pilot support are not added merely because they lie in a covered county.
- Central configuration: [`src/data/localCities.ts`](../../../src/data/localCities.ts), alongside the existing county configuration. Each mapping includes a civic-center ZIP, municipal source URL, physical address, actual check date and an existing supporting location ID. All 20 ZIPs are present in the hosted Census data and intersect the assigned county. County grouping is navigation, not a claim that a city or ZIP stays within one county.
- Shared `PilotCitySelector.astro` markup/SCSS and `pilotCitySelector.ts` enhancement. Selecting a city fills the ZIP without submitting, changing radius, moving focus or creating history entries. Clearing the optional choice retains the entered ZIP. Manual ZIP input synchronizes only an exact configured central ZIP; all other ZIPs clear the city control.
- **ZIP remains the sole saved geographic search value.** No redundant `city` parameter is introduced. Existing arbitrary query parameters, categories, radius, direct-to-results hash and search history remain intact. Initial URLs, Back/Forward and reload synchronize the control from ZIP; homepage entry retains its result handoff. Manual nationwide searches continue to work.
- Existing **Raleigh 27610 / 50-mile defaults remain unchanged**. The optional Raleigh shortcut uses independently verified downtown/civic ZIP **27601**. The initial city choice is blank for 27610 because it is not the configured central ZIP; selecting Raleigh deliberately changes the ZIP to 27601. This avoids relabeling or silently replacing a manual ZIP.
- Native labels, county optgroups, keyboard type-ahead, Tab/Shift+Tab, visible focus and at least 44-pixel select targets. With JavaScript unavailable the optional control is hidden and the existing ZIP/radius forms and discovery fallback remain. No new dependency, city landing page, matching algorithm or analytics event is introduced.
- Responsive checks at 320, 390, 820, 1280 and 1440 pixels. Two existing 320-pixel overflows found during these checks were corrected: the header wordmark now fits alongside its controls below 22rem, and homepage group-grid children can shrink. No clipping or hidden-overflow workaround is used.

## Three authentic logos acquired and integrated

The existing centralized acquisition workflow performed dry-run validation, reviewed incremental publication, optimization, hashing, full catalog validation and backlog refresh. See [logo-manifest.json](logo-manifest.json) and the shared acquisition ledger for original source URLs, retrieval attempts, geometry, hashes, restrictions and editorial decisions.

| Business | Authentic source and treatment |
| --- | --- |
| Bud’s Tavern | Exact 488 × 465 rectangle containing the complete tavern mark on the business’s own November 2026 calendar, linked from its official website. The current December calendar and premises sign corroborate identity. The separate Taste Buds Catering art was rejected. Original logo colors, white panel and geometry are preserved; no redrawing or retouching. Raw calendar hash and crop coordinates are recorded. |
| Quail Ridge Books | Original red-quail/book and black-wordmark PNG from the bookstore’s own blog header, which links to the canonical store. Main-site access returned 403. The 2019 asset path is retained as provenance; the acquisition date does not assert a new rebrand or a fundraising verification. |
| Shake Shack | Original green burger SVG from the header of the brand’s own merchandise store. Main and investor page access returned 403. The explicit IP restriction remains in the review ledger; the owner’s direction in this task is recorded as the editorial integration decision. No license, permission, affiliation or endorsement is claimed. |

Brand inventory is now **100/100 authentic hosted business logos, 101 registered asset variants, zero missing assets**. All seven previously recorded usage conditions remain separate owner-review items. Existing 97 hosted brand records/assets are preserved. No factual provider or location verification dates were advanced.

## Validation and review

**PASS:** 180/180 automated tests; preview and production-mode builds; 15 dedicated city-browser observations, 38 local-search viewport checks, 18 branding checks and 25 broader browser observations. Live staging verified all 100 profiles, 101 exact asset hashes, the unchanged 111-record geographic payload, 128 sitemap URLs, 39 legacy routes and 78 redirect variants. No page errors were recorded. An existing time-sensitive browser fixture was made deterministic so network loading cannot cross its one-second pre-expiration test instant; this is a QA-only correction.

[validation-results.json](validation-results.json) contains final automated, browser and staging receipts. The dedicated regression script is `scripts/local-fundraising/city-browser-qa.mjs`; it exercises every mapping on both forms, city/manual-ZIP synchronization, unchanged radius/defaults, keyboard controls, homepage handoff, unrelated query parameters, history/reload, nationwide ZIP entry, five viewport widths, all three newly hosted logos and no-JavaScript behavior. The broader existing local, branding and audit suites are also run.

Production-mode build validation uses the existing test-only GA Measurement ID; staging is rebuilt with analytics inactive. Staging keeps `noindex, nofollow, noarchive` and an empty production route list. Review destinations after deployment: homepage local-search entry, `/providers/local/`, `/branding-review/`, and the three business profiles.

## Plan reconciliation and remaining issues

All requested selector, centralized mapping, synchronization, defaults, reuse, navigation/history, keyboard/mobile, dependency, logo, test, commit and staging items are implemented. No requested item is deferred.

- **BLOCKER:** none for staging review. Production promotion still requires the owner’s approval.
- **BACKLOG:** seven recorded logo usage conditions remain visible; editorial identification is not permission. The December release’s existing provider verification and research backlog is unchanged.
- Cross-county ZIPs and approximate Census ZIP reference points remain existing geographic limitations. A city shortcut does not prove participation by a particular store or constrain results to a municipal boundary.
