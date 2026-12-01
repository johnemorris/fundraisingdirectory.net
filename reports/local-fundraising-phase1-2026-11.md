# Local Fundraising Discovery — Phase 1 delivery

November 28, 2026. Branch: `codex/local-fundraising-phase1`, based on fetched/verified main `e3a7cf4f97bbad3750270d92fb3994e6891e3094`.

Implementation: `2836d905d6801a0167e609ce394d758fb7858347`. Portable provenance tests and inventory-growth guards: `b46431ccf4d8661e39c9228c2a9491b605f0af4e`. The subsequent documentation commit archives this report and browser/source evidence. Nothing was pushed, merged or deployed.

## Result and architecture

Implemented `/providers/local/`, the substantive `/local/wake-county-nc/` pilot hub, homepage ZIP entry, provider navigation/directory links and optional Finder handoff with ZIP preservation. Results separately identify confirmed nearby participation, location-dependent options, national/online programs and in-kind support. Booking and source evidence remain visible. An unknown ZIP or outside-market search receives national alternatives and an explicit incomplete-coverage explanation. Failed lookups clear prior local matches; no-JavaScript visitors retain useful server-rendered links and hub content.

The existing canonical provider/program model is extended with optional participation, scheduling, reach, seasonal and source metadata. Nine normalized location/territory records link to canonical brand and program IDs; local economics and schedules are isolated overrides. There are no duplicate provider records for individual stores. Unverified candidates cannot become confirmed results through the matching layer.

The implementation remains static Astro with component-scoped SCSS/rem units. A browser-safe pure matcher uses Haversine radius checks and explicit ZIP/county territories. Sourced storefront matches can cross market/state boundaries. Unresolved mobile territories receive neither fabricated boundaries nor distances. The provider payload is **64,963 bytes** before compression. There are no new dependencies, database, paid map service or runtime geocoding calls; lockfile, Worker deployment configuration and the Privacy page remain unchanged.

Detailed architecture, licensing, source semantics, commands and future ingestion instructions: [operating guide](../docs/local-fundraising.md).

## Inventory and reconciliation

All four supplied research deliverables were read and preserved byte-for-byte. Their actual JSON contains **44 candidates**, despite metadata saying 40 and inconsistent narrative status counts. The ledger reconciles every actual row rather than adopting those totals or the research's suggested 12–15-record cap.

| Inventory | Delivered |
| --- | --- |
| New canonical providers | 35 |
| Reused providers | Chipotle and Panera; original terms/dates preserved |
| Newly imported programs | 45, split when formats have different terms |
| Pilot catalog | 37 brands / 47 programs |
| Entire active directory | 84 providers / 116 programs |
| Normalized geographic records | 7 storefronts + 2 mobile operators |
| Confirmed storefront participation | Sky Zone Raleigh only |
| Other storefronts | 6 location-dependent; no Raleigh terms inherited by Apex |
| Mobile operators | Kona Ice Raleigh and Western Wake advertise fundraising; exact ZIP boundaries unresolved |
| Separate national/online programs | 18 at this snapshot |
| Deferred candidates | 7; reasons recorded individually |

Deferrals: `wc_021` Hwy 55, `wc_023` Two Roosters, `wc_024` Milton's, `wc_025` Gonza, `wc_026` Randy's and `wc_044` Pelican's lack sufficient published program evidence. `wc_022` Bad Daddy's is corporate/ad-hoc support without an established open program. Biscuitville and Dick's are accurately qualified as in-kind; Urban Air's pass donations are a separate in-kind format. Eligibility is not presented as a preferred-audience recommendation.

The [44-row ledger](../docs/local-fundraising-import.json) contains dispositions, reasons and canonical provider/program IDs. Source URLs, research dates, booking rules and seasonal restrictions are retained. Unknown fees and location-dependent economics remain qualified or unknown; different profit models are not normalized into a misleading single percentage.

## Geographic coverage, licensing and costs

The locally hosted federal Census 2025 Gazetteer plus 2020 county intersections contains **33,791 ZCTAs**, split into **896 prefix assets**. Total raw chunk size is **1,491,693 bytes**; median **1,629 bytes**, maximum **4,047 bytes**. Each submission fetches one same-origin prefix. The [manifest](../public/data/zcta/manifest.json) records source URLs, hashes, public-domain basis and limitations. **41 ZCTAs intersect Wake County**; these are not every postal ZIP in the county.

Six supplied addresses have conservative Census matches. Jeremiah's address remains unpinned because the response matched a different street name. PO Box/new/unique ZIPs may lack ZCTAs; distance is an approximate straight line from an area point, not a driving route. ZIP strings retain leading zeros. Reference coverage does not imply researched local participation, and national availability does not establish a participating nearby store.

Incremental paid operating cost: **none required**. Assets use existing hosting and matching runs in the browser; normal hosting quotas and network/build resources apply. No device geolocation, new tracking, API subscription, external account or affiliate enrollment was added. ZIP URLs can appear in normal existing server logs/consent-controlled analytics; there is no new third-party mapping transmission.

## Ingestion, verification and referrals

The reusable JSON batch intake validates complete canonical providers and normalized locations, duplicate brand domains/slugs, references, source evidence and dates. Dry-run is default; writing requires explicit editorial approval in the batch and `--write`, and refuses existing destinations. Existing-brand updates use the existing intake/review workflow or an explicit reviewed location-file patch. Initial research import inputs and publication corrections remain reproducible without scraping speculative stores.

The source checker provides bounded concurrent fetching, HTML/PDF fingerprints and stale/broken/changed/uncheckable review flags. It **never automatically refreshes factual dates or statuses**. The 90-day alert is not a review SLA. No unattended schedule or messaging was installed.

November 28 observation: **57 URLs**, with **18 review flags**: 14 uncheckable (access restrictions, oversized or script-only responses), three changed hashes and one broken historical URL. Blocked responses or page chrome changes are not closure evidence. [Machine report](local-fundraising-source-review-2026-11.json).

The broken Publix landing URL is retained as evidence, replaced for booking with current official Community Relations contact information, and supplemented with an official participation document; current enrollment is visibly marked for recheck. Jeremiah's dead fundraising URL was replaced with its current official page and locator. These narrow source corrections do not silently advance provider verification dates.

The official Panda fundraiser page supports ordinary Neighborhood/Virtual formats. The research's Community Ambassador boost remains an investigation lead: accessible primary terms did not establish this directory's eligibility, enrollment, attribution or compensation. No referral boost guarantee, affiliate relationship or unapproved link was published. Texas Roadhouse organization gift-card links are not directory commission evidence; Kendra Scott/Barnes & Noble retail affiliate possibilities remain distinct and unconfirmed. Details and official links are in the operating guide. No outreach was sent.

## Scope reconciliation

| Objective | Disposition / evidence |
| --- | --- |
| Backward-compatible metadata and normalized geography | Implemented; shared schemas, linked collection, reference validation |
| Supported Wake inventory without arbitrary cap | Implemented; 44-row ledger, 35 new + 2 reused, seven defensible deferrals |
| Reusable ZIP/radius and national fallback | Implemented; public-domain prefix data, pure matching, boundary/failure tests |
| Storefront / territory / national distinctions | Implemented; sourced location confirmation and unresolved territories isolated |
| Search + substantive pilot hub + safe indexing | Implemented; noindex search, self-canonical hub, one sitemap hub, no generated ZIP pages |
| Existing entry points and Finder preservation | Implemented; ZIP handoff, existing ranking/filter/URL behavior tested |
| Structured ingestion and source-review foundations | Implemented; CLI validation/publication and machine review reports; factual dates protected |
| Panda/other referral investigation | Completed to available primary evidence; directory eligibility remains an owner/provider follow-up |
| Accessibility, responsive layout, tests/builds | Implemented and validated within the checks below |

The architecture recommendation's commercial ZIP vendor, narrow initial cap and later edge lookup were changed intentionally: the user requested all supportable records and public-domain data; measured prefix assets make an edge search endpoint unnecessary at this scale. Self-service location submission UI and automated review scheduling were not required for this phase's structured ingestion/verification foundations.

## Validation

- **136/136 unit/integration tests pass**, including 19 new tests for schema rejection, source linkage, baseline factual preservation, exact candidate dispositions, distances, radius/territory/county boundaries, seasonal dates, missing ZIPs, ingestion duplication, existing intake roundtrip, source alerts and matching performance. Baseline preservation checks use semantic fingerprints and work in shallow checkouts.
- **SEO release gate and production-mode build pass**: 139 HTML pages; 113 unique indexable sitemap URLs; 15 published guides and 22 noindexed placeholders preserved. Every sitemap destination is reachable through homepage HTML links. Search parameters remain noindex with the base canonical; pilot ItemList matches visible brand records.
- **Rendered output checks pass**: 84 providers / 77 school matches, 84 provider + 15 guide search records, 156 valid JSON-LD blocks and 372 local asset references. Existing dated-offer fallback and Privacy consistency checks pass.
- **Local Worker preview passes**: all 113 indexable URLs, all 39 canonical legacy routes, 78 direct 301 variants, query canonical, robots/sitemap and genuine 404. Only loopback/local assets were used.
- **Local browser QA passes 21 viewport observations** at 390/820/1280/1440: homepage, search, hub and representative new provider pages; ZIP/radius and URL behavior, territory/in-kind/national separation, invalid/outside-market/missing ZIP fallback, failed lookup clearing, keyboard form/menu/table, current navigation, no-JavaScript access and no page errors. ZIP lookup requests remain same-origin.
- **Existing browser regression QA passes 23 viewport/date observations**: Finder two-answer flow/optional exits, comparison, section/global search, mobile filters, provider form, navigation, Panera date boundaries, no-JavaScript fallback and GA4 consent. Zero Google requests before consent; test submissions were intercepted and no email or analytics event was sent.
- Research hashes match original inputs. No dependency or lockfile churn. Existing research, other branches/worktrees/stash and archived independent-audit screenshots were preserved. Markdown hard-break whitespace in supplied research was intentionally retained; changed implementation files pass whitespace checks.

Browser evidence: [local results](local-fundraising-qa/results.json), [existing-feature regression results](local-fundraising-qa/regression-results.json), and screenshots in that directory. Production-mode QA used a synthetic measurement ID and intercepted analytics; release must rebuild using the owner's real environment values and the approved final SHA. `/status` and footer metadata validation preserve the established version conventions.

## Release recommendation and remaining actions

Recommend owner-reviewed staging release as an **explicitly limited Wake pilot**, followed by production only after explicit approval. Rebuild the approved SHA with real environment settings, rerun the existing release gate/Worker checks in preview, inspect the two local pages and representative profiles, then promote through the established release workflow. Production is untouched. There is no unresolved engineering blocker in the tested scope; incomplete location coverage and enrollment/referral uncertainty remain visible rather than asserted away.

Top remaining actions by impact:

1. **Primary-source location research:** confirm participating Wake storefronts and Kona event-ZIP boundaries, then add reviewed location records. This has more value than expanding nominal geographic coverage or publishing more hubs.
2. **Editorial operations:** review the 18 source alerts, especially current Publix enrollment, and assign an owner/cadence for running the checker. Automated hashes flag review work; they never certify current facts.
3. **Provider permission:** obtain written Panda Ambassador eligibility/terms and investigate other publisher referral terms before any enrollment or commercial link. Search Console monitoring after an approved release can assess the pilot hub; no rankings or indexing outcomes are promised.
