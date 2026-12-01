# December 2026 local expansion research

Research date: **December 1, 2026**. Production comparison baseline: **`4798765e667e79284cb183b29ffd64c051575d0e`**.

**Durham County is the strongest next expansion market in this research sample.** It has nine confirmed local host opportunities across five businesses, compared with three across three businesses in Orange, two across one business in Johnston, and one in Franklin. Finish the additional verified Wake opportunities first, then consider Durham for the next county launch. This is an evidence-based editorial recommendation, not authorization to publish or deploy.

The package contains **67 new location/operator research leads, normalized to 33 business identities and 33 program records**. Thirteen businesses reuse existing canonical providers, brands and program IDs; twenty require review for a new canonical provider. Businesses are not duplicated by county. A candidate is a new location or operator opportunity, **not a new business**: this is not a claim to have found 50 new brands. All candidate locations/operators are absent from the baseline location inventory. Three records document in-kind or restricted-beneficiary findings, leaving 64 prospective cash/product-fundraising leads, including held inquiries.

| Participation finding | Leads | Treatment |
| --- | ---: | --- |
| Official participation evidence | 22 | Review for ingestion; does not mean an event or date is approved |
| Location-dependent | 37 | Hold until exact store participation and terms are confirmed |
| Unverified | 5 | Hold; conflict, indirect evidence or program currency unresolved |
| In-kind only | 2 | Separate donation-support review |
| Restricted beneficiary | 1 | Exclude from open fundraiser discovery |

Of the 22 confirmed leads, 20 are local host venues. North Carolina Fun Services is a supplier headquartered in Youngsville, and Kona Ice of Clayton is a mobile operator with unresolved territory. Neither is counted as an additional confirmed host location in county density.

## Deliverables

| File | Purpose |
| --- | --- |
| [candidates.json](candidates.json) | Authoritative normalized research data: businesses, programs, sources, candidate locations/operators and unresolved fields |
| [candidates.csv](candidates.csv) | Flattened review/ingestion table; program terms and source URLs are included in each row |
| [candidate-catalogue.md](candidate-catalogue.md) | Readable county-by-county candidate index and program research summary |
| [county-comparison.json](county-comparison.json) | Reproducible candidate counts and density calculations |
| [existing-provider-locations.batch.json](existing-provider-locations.batch.json) | Nine schema-valid location records linked to existing providers; no new providers or approval flag |
| [baseline-reference.json](baseline-reference.json) | Baseline provider/program/brand identities and 55 existing locations used for deduplication |
| [validate.mjs](validate.mjs) | Read-only structural, identity, evidence, deduplication and count validation |
| [validation-results.json](validation-results.json) | Final check results and explicitly preserved unrelated workspace files |

The working checkout was `33963720f8cbbc1bd460e81a5c9386c9a8e46d9a` on `codex/local-fundraising-release-closeout`. Provider, location and brand records were unchanged between that checkout and the requested production baseline. Research files are the only additions; no application code, existing data, production configuration or deployment was changed.

## County comparison and expansion decision

| County, in requested research order | Leads | Distinct businesses researched | Confirmed host locations | Confirmed host businesses | Confirmed hosts per 100 land sq mi |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wake | 29 | 13 | 5 | 4 | Not calculated; incremental pilot additions only |
| Johnston | 10 | 8 | 2 | 1 | 0.25 |
| Franklin | 5 | 5 | 1 | 1 | 0.20 |
| Durham | 17 | 10 | 9 | 5 | 3.13 |
| Orange | 6 | 6 | 3 | 3 | 0.75 |

Density = confirmed local host locations in this package ÷ county land square miles × 100. Rounded land areas are 792.0 Johnston, 491.9 Franklin, 287.6 Durham and 397.6 Orange, from the respective [Johnston](https://data.census.gov/profile/Johnston_County,_North_Carolina?g=050XX00US37101), [Franklin](https://data.census.gov/profile/Franklin_County,_North_Carolina?g=050XX00US37069), [Durham](https://data.census.gov/profile/Durham_County,_North_Carolina?g=050XX00US37063) and [Orange](https://data.census.gov/profile/Orange_County,_North_Carolina?g=050XX00US37135) Census profile search summaries reviewed on the research date. Direct profile pages require JavaScript; QuickFacts direct retrieval was partly blocked. These are rounded comparison denominators, not newly surveyed geography.

This is **observed verified-program density, not an exhaustive market census**. Search visibility, accessible booking pages and research coverage affect the result. All storefront county assignments remain desk-reviewed and provisional pending exact-address geography review. The existing ZCTA files support all 64 candidate postal-code/county combinations available for checking; a ZCTA intersection cannot prove which side of a county boundary a specific building occupies. The Durham lead is also supported by breadth: removing Panera entirely leaves four confirmed Durham host businesses, versus two in Orange, one in Franklin and none in Johnston in this sample. Its result is therefore not solely five cafés from one chain.

### 1. Additional Wake opportunities

Prioritize five new confirmed host locations across four businesses:

- **Jeni’s Village District**, 2014 Cameron Street: shop-specific fundraiser booking page. The offer is 25% of all qualifying in-store sales during the approved event, not only supporter-tagged receipts. [Local source](https://fundraising.jenis.com/locations/village-district).
- **Quickies Car Wash**, 102 Baines Court, Cary: 50% of wash purchases through the assigned digital fundraising link; schools, teams and nonprofits can apply. [Local program/application](https://carwashquickies.com/fundraising/).
- **Galaxy Fun Park**, 14460 Falls of Neuse Road: Wednesday–Friday fundraiser package; 15% of package and café sales, with two-hour attractions/trampoline access. General group deposits/minimums must be reconciled with fundraiser-specific terms. [Program](https://galaxyfunpark.com/group-outings/fundraising-events/), [group conditions](https://galaxyfunpark.com/group-outings/).
- **Bumble Brews**, Raleigh and Cary: the operator’s brochure names both venues and offers Spirit Nights with a share of attendee proceeds. The percentage is unpublished. Its paid sponsored-play prices are a separate commercial offer, not fundraising profit. [Official brochure, pp. 1–2](https://www.bumblebrewsplaycafe.com/uploads/b/77c2a9e0-685d-11ee-8a80-59368a75ef5b/NewCorporate%20Events%202.pdf).

Alpaca, City Barbeque, Brixx, Piada and Shake Shack offer substantial follow-up inventory, but reviewed locators and brand programs do not independently confirm each store. Big Air Raleigh has a local fundraiser page alongside conflicting chain-locator “Coming Soon” labels; keep it held until operating status is reconciled. Quail Ridge Books is a literacy-focused donation lead, and Page 158’s sale benefits its own named charity rather than arbitrary applicants. [Big Air local program](https://www.bigairusa.com/big-care/raleigh), [Quail Ridge requests](https://quailridgebooks.com/donations), [Page 158 beneficiary restriction](https://page158books.com/event/2026-10-05/first-day-used-book-fundraiser).

### 2. Johnston

The strongest immediate additions reuse **Panera**: 81 District Way, Clayton, and 1716 E Market Street, Smithfield. Clayton displays 25% with a $150 net-sales minimum. Smithfield’s fundraiser page confirms the location but does not expose current rate/format details. [Clayton booking](https://fundraising.panerabread.com/locations/clayton-hwy-42-ne-flowers-pkwy), [Smithfield booking](https://fundraising.panerabread.com/locations/smithfield-e-market-st-west-of-i-95).

**Kona Ice of Clayton** explicitly offers fundraising, but no exclusive territory, exact county coverage, street office address, giveback rate or minimum was established. Reuse `kona-ice`, `brand-kona-ice` and `prog_510420`; match the event ZIP through the operator instead of inventing a county service area. [Operator request page](https://www.kona-ice.com/local-site/kona-ice-of-clayton/).

Follow up with Smithfield’s Clayton/Smithfield, Culver’s Clayton, Chipotle Smithfield, Lowes Foods Clayton, Publix Flowers Crossroads and Chick-fil-A Smithfield-Selma. Smithfield’s publishes a 30% participating-store offer but its store-selector options were not readable. Lowes Club Cash has a published 6% discount on $500+ gift-card purchases, while local fulfillment still needs checking. Publix’s legacy program URL returned 404; do not reuse the pilot’s legacy formula as current. [Smithfield’s terms](https://www.scnbnc.com/fundraising/), [Club Cash](https://support.lowesfoods.com/hc/en-us/articles/21967916722189-What-is-Club-Cash).

### 3. Franklin

**Bud’s Tavern**, 823 Youngsville Boulevard South, explicitly welcomes fundraiser requests. The financial arrangement is custom and unpublished; obtain costs and net proceeds before presenting an organizer benefit. Past chili-cookoff proceeds are not a standing guarantee for another organization. [Fundraiser invitation](https://www.budstavernnc.com/services-6), [contact/application](https://www.budstavernnc.com/contact).

**North Carolina Fun Services**, 20-A Winash Way, Youngsville, offers wooden-rose fundraising and school gift-shop services. Research the wholesale margin, order minimum and fulfillment separately; the headquarters does not establish an exclusive county territory. [Supplier](https://funservicesnc.com/).

Bojangles Louisburg and Zaxbys Louisburg remain operator-dependent. The reviewed Zaxbys AMG fundraising offer belongs to a particular licensee; Louisburg’s ownership by that licensee was not established. HomeSlice’s historical BBQ fundraiser is only a discovery lead, with no official open applicant program confirmed. [AMG-specific program](https://www.zaxbysamg.com/fundraising), [HomeSlice official contact](https://homeslicetavern.com/reservations).

### 4. Durham

Five **Panera** locations appear in its participating fundraising directory: Duke, Gateway Terrace, Independence, Ninth Street/Erwin Mill and Southpoint. Some pages show old calendars, and Ninth Street still exposes a July-only 30% promotion. That offer expired before this research; no December rate is inferred from it. [Participating directory](https://fundraising.panerabread.com/locations/near/north-carolina/durham), [Ninth Street formats](https://fundraising.panerabread.com/locations/durham-shops-at-erwin-mill).

Four additional confirmed hosts supply meaningful category diversity:

- **Hangry Joe’s**, 1125 NC-54 #201: local operator advertises 20% event sales and recommends Monday–Wednesday 5–8 pm. The displayed scheduler is not evidence of a currently available date. [Local program](https://hangryjoesdurham.com/fundraising).
- **Jeni’s Brightleaf**, 908 W Main Street: local fundraiser booking page; same corporate eligibility and seasonal-slot restrictions as the other Jeni’s candidates. [Booking](https://fundraising.jenis.com/locations/brightleaf).
- **Autobell**, 5206 NC-55: location page explicitly offers fundraising. Its current card margin was not independently reverified because the central program page rendered only navigation. [Local source](https://www.autobell.com/location/north-carolina/durham/5206-nc-55/).
- **Durham Bulls/Bull City Hospitality**: nonprofit concessions work, with four adults per game, ten-game minimum, season agreement, 501(c)(3) proof and liability insurance. Commission percentage and next-season openings require the coordinator. Street address was not independently captured; it remains null in the candidate. [Program](https://www.milb.com/durham/ballpark/non-profit-fundraising).

Alpaca, City Barbeque and Barnes & Noble are held store-level leads. Panda at NCCU is a campus location; ordinary retail fundraiser participation cannot be assumed. LocoPops has a December 1–2 school-calendar event, but merchant terms and open application eligibility remain unverified. [Panda campus identity](https://www.pandaexpress.com/locations/nc/durham/3591), [school calendar](https://www.dpsnc.net/o/moreheadmontessori/).

### 5. Orange

Three confirmed hosts: **Panera W Franklin Street**, **Jeni’s University Place**, and **Carolina Car Wash in Carrboro**. The latter offers wash events and passes but does not publish a fixed margin. Its marketing mentions Chapel Hill/Durham; only the Carrboro address was established, so there is no fabricated Durham location. [Panera](https://fundraising.panerabread.com/locations/chapel-hill-w-franklin-st-west-of-columbia-st), [Jeni’s](https://fundraising.jenis.com/locations/university-place), [Carolina program](https://www.carolinacarwashanddetail.com/fundraising), [Carrboro address](https://www.carolinacarwashanddetail.com/).

Alpaca and Barnes & Noble require local confirmation. Maple View Farm accepts advance written donation requests, including possible prize certificates; this is in-kind support, not verified cash fundraising. Its research address is a promotions mailing address. [Maple View instructions](https://mapleviewfarm.com/home/sample-page-2/ice-cream/).

## Evidence and geographic controls

Research used official merchant/operator pages, official booking platforms linked by merchants, and the existing pilot/canonical catalog. Secondary results were discovery leads only. One beneficiary-primary school calendar is retained explicitly as a lead. There was no email, telephone outreach, form submission, account enrollment or transaction.

`checked_at` records the desk-review date. `verified_at` records participation verification and is **null for all unconfirmed candidates**. Search-indexed official text and cached page extracts can predate the review; neither an HTTP response nor a page checked on December 1 proves the business updated its terms on that date. Each source records access quality, authority and a finding. Some calendars were months old, some pages were partial, and some URLs failed. These limitations are preserved instead of manufacturing current availability, terms or eligibility.

Store identity, brand-program existence, exact-location participation, geography and financial terms are separate claims. A confirmed program can have unpublished economics. A location-dependent candidate is not affirmative proof of refusal, nor a verified participant. No new rate was propagated across franchises. No precise coordinates, travel distances, ZIP-exclusive territories or guaranteed earnings were invented.

Do not assign county from a mailing city. In particular, baseline Panera `loc_panera_garner_nc_hwy_42_east_of_i_40` (5158 NC Highway 42) and Smithfield’s `loc_smithfields_garner_veterans` warrant exact county/address review. Smithfield’s official selected-store page describes 5180 Highway 42 West while another baseline address uses Veterans Parkway. These are review flags, **not corrections made by this assignment**, and they do not count as new leads. Chapel Hill and Cary border-area candidates also require exact-point review. [Smithfield’s published address list](https://www.scnbnc.com/door-dash/).

Other investigated results were not inflated into new opportunities: Hill Ridge Farms had general group/corporate offerings without an established fundraising return; a historical PDQ Durham address conflicted with current Panera identity; Brixx’s current official location list did not establish a Durham-city store; the Ruckus program article returned a navigation-only fallback; and the Alpaca Miami Boulevard location was marked coming soon. Generic philanthropy, coupons, private room rental and a past charity event are not interchangeable with an open fundraising program.

## Ingestion contract and remaining review

The normalized JSON is an ingestion-ready **research queue**, not a wholesale production-provider import. Join candidates → `business_key` and `program_key`, then resolve evidence through `source_ids`. Shared brand terms live once in `programs`; location observations and any local terms remain on the candidate. The CSV is a flattened derivative for review. Do not create one provider per row or per county.

For the thirteen reused businesses, retain the exact canonical slug, brand ID and program ID. For twenty new businesses, `proposed_slug` is a proposal only: create and validate one canonical provider and appropriate program(s) after editorial review. No synthetic production `prog_` or brand IDs were allocated. No unapproved logo assets or affiliate relationships were introduced.

The nine-record existing-provider batch contains eight Panera locations and Autobell Durham. It passes the repository’s actual `localBatchSchema` and cross-reference validator. Every record has a local economics override: four establish the locally published 25%/$150 Panera offer, while five explicitly mark local economics `researched-unknown`, preventing accidental inheritance of a national rate. It contains **no approval flag**. It is structurally ingestible, subject to editorial/geographic review; it is not approved for publication.

The current write-mode importer refuses to overwrite an existing provider’s location file. Accordingly, its `publish --write` operation is **not** the way to apply this reused-provider batch. A later authorized ingestion must merge approved new location IDs into their existing provider files, preserve unrelated locations/sources, and validate the combined catalog. New market metadata/hubs and SEO decisions belong to that later implementation, not this research task. Existing sources: [local architecture](../../../local-fundraising.md), [location schemas](../../../../src/data/localRecords.ts), [intake validation](../../../../scripts/local-fundraising/intake.ts).

Before publication: verify exact county/address for each approved storefront; complete missing Bulls street address and Culver’s ZIP; obtain current store participation for held leads; resolve incomplete financial/eligibility/application fields using written merchant terms; verify current calendar availability; and obtain event-ZIP acceptance for mobile operators. In-kind and restricted-beneficiary rows must remain separate. These are explicit ingestion gates, not a claim that every researched lead is publication-ready.

## Validation

From the repository root:

```sh
node docs/research/december-2026/local-expansion/validate.mjs
node scripts/local-fundraising/intake.ts validate docs/research/december-2026/local-expansion/existing-provider-locations.batch.json
```

Checks cover normalized schema, unique businesses/domains/programs/locations, canonical provider/brand/program ownership, baseline location deduplication, official participation evidence, null verification dates for holds, unresolved territory boundaries, existing ZCTA county compatibility, county totals/density, and local economics overrides. Application build/UI tests are not relevant to these documentation-only additions; application source and existing production data were not changed. No merge, push, commit or deployment was performed.
