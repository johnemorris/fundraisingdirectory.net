# Local discovery coverage and staging review

November 28, 2026. Branch: `codex/local-fundraising-phase1`. Accepted baseline: `a872c46388b060ec00196f95e37bd9c7bc86b017`. Deployed code: **`fef63f7d87aef2163005c9582bc049e2cbc29a07`**. Subsequent report/evidence changes contain no application changes.

**[Review ZIP discovery on staging](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27587&radius=10)** · **[Wake County hub](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/local/wake-county-nc/)**

## Before / after

| Geographic inventory | Accepted baseline | Staging |
| --- | ---: | ---: |
| Normalized geographic records | 9 | 55 |
| Storefronts | 7 | 52 |
| Confirmed participation or shopping/redemption storefronts | 1 | 44 |
| Confirmed storefronts with usable coordinates | 1 | 43 |
| Storefronts requiring participation confirmation | 6 | 8 |
| Fundraising operators with unresolved boundaries | 2 | 3 |
| Verified exclusive service territories | 0 | 0 |
| Distinct geographically supported programs | 1 | **15** |
| Brands / business categories supporting those programs | 1 / 1 | **12 / 4** |

The target is met across food, retail, entertainment and car-wash services. Multiple branches are not counted as separate programs. Shopping/card redemption is distinguished from hosting a Spirit Night; event approval and organizer eligibility still apply. One confirmed Smithfield’s address has no reliable coordinate and remains in the hub rather than radius results. No Kona territory boundary was invented.

All **44 original businesses** are reconciled in the [candidate and source review ledger](local-fundraising-coverage-review-2026-11.json). The original 35 new/two reused brands remain canonical records; seven unsupported candidates remain deferred. The directory now has **84 canonical brands, 83 active**. Local discovery contains **36 eligible brands / 46 programs**: one unsupported Harris Teeter model and one Noodles voucher format were excluded, while a sourced Lowes Foods Club Cash format was added. There are 117 canonical program records, including retained unverified history. No duplicate brands were created.

Participation evidence comes from official booking directories, named choices in fundraising forms and explicit location pages. Identity-only American Pride, Urban Air and North Hills records remain location-dependent. Jeremiah’s official locator supplied the previously missing Wake Forest point and the Wendell Falls point. Current sources also corrected [Harris Teeter’s school-linking claim](https://www.harristeeter.com/i/round-up), [Noodles’ current 20% rate](https://www.noodles.com/fundraising/), Lowes Foods qualifying purchases/format distinctions, and a supplied Kendra request portal labeled DEMO. Whole-record verification dates were not automatically advanced.

## Source alerts and referrals

All **18 original alerts** have individual written dispositions in the ledger:

- **Two genuine URL problems:** Jeremiah’s old domain/path is replaced by the current form and local evidence. Publix’s historical 404 remains in provenance; its official document/contact fallback is retained with enrollment marked for recheck, without a confirmed local pin.
- **Three benign content changes:** Stars and Strikes homepage, locator and Raleigh-page hashes changed with rotating content. Current fundraiser options and the Raleigh request selector were reviewed; only these three fingerprints were accepted.
- **13 monitoring/access limitations:** Panda, Freddy’s, Jason’s, Chipotle, Barnes & Noble, Bojangles, CPK, Dick’s, Kendra Scott, Raising Cane’s, Texas Roadhouse, its gift-card portal and Zaxby’s. Blocks, script shells, oversized pages and network failures are not closures. Jason’s official readable directory supports two Raleigh records; unverified branches elsewhere were not promoted. Technical limitations remain documented rather than marked healthy.

Panda’s [official overview](https://community.pandaexpress.com/fundraisers), public FAQ and legal link did **not establish the claimed Ambassador offer, third-party publisher eligibility, attribution or compensation**. Ordinary organizational fundraiser proceeds do not establish directory commission. No boost guarantee, enrollment, outreach or affiliate link was added; written primary terms are still required.

## Search, usability and validation

Both local and deployed browser checks cover **15 ZIP scenarios**: Wake Forest 27587, Rolesville 27571, Raleigh 27604, Cary 27511, Apex 27502, Garner 27529, Knightdale 27545, Zebulon 27597, Wendell 27591, Holly Springs 27540, adjacent Durham 27701 and Johnston 27577, New York 10001, unsupported 27588 and 00000. Separate checks reject malformed ZIP/radius URLs and clear stale results after a failed lookup. Durham correctly finds researched Wake-area stores within the radius; Johnston/New York show no invented local matches and retain national alternatives. [Exact scenario outcomes](local-fundraising-enrichment-qa/staging-results.json).

Results group branches by program, expose all locations through native disclosures, separate unconfirmed portals/national options, and move keyboard focus to results after submission. The hub groups source records by community. Mobile/desktop review corrected repetitive search copy and dark-hero label contrast. Source details, keyboard navigation, no-JavaScript access, current navigation and Finder ZIP handoff remain usable.

**Passed:** 143/143 tests; production-mode and final preview builds; SEO release gate; rendered JSON-LD/link checks; 112 indexable URLs, 39 legacy routes and 78 direct 301 variants; 15 published guides and 22 noindexed placeholders. Local browser suites pass 45 viewport/date observations; staging passes 22 observations plus all ZIP scenarios, at 390/820/1280/1440 widths. Existing Finder, comparison, forms, consent and dated-offer checks pass; no live submissions or analytics events were sent. No dependencies or lockfile changes. The four original research files are unchanged.

## Staging and recommendation

The isolated public staging Worker has only static assets and its noindex setting; no production routes/data bindings. Analytics is inactive. Pages, redirects and errors carry `X-Robots-Tag: noindex, nofollow, noarchive`; robots disallows crawling. HTML canonicals retain production destinations. `/status` and footer identify **`fef63f7d`**, location `preview`. Staging version: `efb96809-3d6e-4e7c-a7a4-e72fe0901e19`. [Deployment/isolation receipt](local-fundraising-staging-receipt-2026-11.json).

Production deployment **`ea5c1112-2764-416b-a914-52f94eafcce1`**, version **`cedafadb-60a1-4bc9-9925-417397d8197d`**, is unchanged. Nothing was merged into main or pushed to unrelated branches. Stashes/worktrees were preserved. No paid mapping/API service was introduced; normal existing hosting/logging quotas apply.

**Recommendation:** review this expanded pilot on staging before deciding production promotion. Remaining work is targeted: obtain mobile territory boundaries and missing/store-specific evidence; confirm Publix enrollment and live Kendra intake while maintaining source reviews; obtain Panda publisher/referral terms. Geographic coverage remains incomplete, confirmed participation never guarantees a bookable date, and no production promotion is authorized by this report.
