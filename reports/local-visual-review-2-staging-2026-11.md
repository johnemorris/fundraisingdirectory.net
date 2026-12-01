# Local Discovery — second owner visual review

November 28, 2026. Branch: `codex/local-fundraising-phase1`. Accepted baseline: report `589b71f` / staging `223dde0e`. **Deployed application: `3f06e245b3cb0d98b7dad6257338e7a57fee1f48`.** Subsequent report/evidence commits do not change the application.

**[Review staging results](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27610&radius=50#local-results)** · [Direct search/pilot page](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/) · [Homepage](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/)

## Owner requests completed

| Request | Delivered and verified |
| --- | --- |
| Location presentation | Site-styled select-only combobox replaces the native location menu. City/street labels omit redundant company names; distances occupy a separate column. Popup width follows the card; height is capped with internal scrolling. Arrow keys, Home/End and type-to-find move the active option without committing; Enter/Space or a pointer choice commits; Escape cancels and Tab exits normally. Full address/Maps link stays beneath the closed control. |
| Switching safeguards | Address, Maps URL, distance, local financial terms, eligibility, booking/scheduling, participation status, source notes and last-checked date follow the selected record. Choosing Sky Zone Apex moves the card to location-dependent results and removes Raleigh’s 20% term. Focus follows the replacement control. Program formats remain separate; no duplicate business cards. |
| Branding | “Logo unavailable” is gone from visitor pages, including failed-image cases. Shared `BrandLogo` uses consistent category icons for unreviewed/restricted assets. The canonical business/asset architecture remains intact. Three additional authentic official-site marks were acquired without modifying their artwork. |
| Pilot disclosure | Navy background, white text and restrained teal accents replace the pale notice. Coverage explanation is consolidated; the existing business-suggestion link remains. |
| Search handoff | Homepage Enter submission and Finder links preserve ZIP/context parameters and add `#local-results`. After asynchronous matching and native anchor navigation settle, the first populated results group receives focus and scrolls directly into view, including under normal motion settings. Direct navigation without the fragment retains the introduction/form. Invalid explicit ZIPs stay invalid and focus the input/error; defaults are never silently substituted. Search/category history supports Back/Forward restoration. |
| Card/page polish | Headline is **Find Fundraising Opportunities Near You.** Cards use compact program/participation copy, consumer-facing financial headings and brief summaries; full source wording, conditions and dated-offer states remain in disclosures. Shared brand categories drive compact filters, URL state and visible business counts. Full addresses and CTA alignment are retained. |

## Visual evidence

At the same ZIP **27610**, radius **50 miles**, browser and 12 nearby businesses, median card height changed as follows. These measurements were captured against the accepted staging build before replacing it:

| Viewport | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| 390px | 765.9px | 612.9px | 20% |
| 1440px | 786.9px | 649.9px | 17% |

[Measured comparison](local-visual-review-v2-interactions/card-height-comparison.json). Wide logos receive a shorter proportional frame; other marks retain sufficient clearspace. Culver’s visible no-tagline signature was measured at **85.3 × 38.9 CSS pixels with 28.2px minimum clearspace**, above its supplied 72 × 33.6px / 24px minimums. [Sizing check](local-visual-review-v2-interactions/brand-size-check.json).

Staging screenshots: [mobile handoff](local-visual-review-v2-staging/mobile-home-handoff.png), [mobile location menu](local-visual-review-v2-staging/mobile-location-options.png), [desktop results](local-visual-review-v2-staging/1440-results.png), [navy pilot/search page](local-visual-review-v2-staging/desktop-search-pilot.png).

## Branding and provenance

**84 canonical business records; four businesses with five hosted logo files**, increased from one business/two files. Culver’s official media marks are retained. Added [Goodberry’s](https://www.goodberrys.com/), [Smithfield’s](https://www.scnbnc.com/) and [Tidal Wave](https://www.tidalwaveautospa.com/) official-site PNGs, locally hosted and checksum/dimension validated. No hotlinks, generated brand marks, recoloring or inferred palettes.

The three additions use a distinct **editorial-identification** classification: authentic official art identifying a business in this independent directory, with **no express license, sponsorship or affiliation asserted**. Missing published guidelines are not classified as a prohibition. Actual restrictions remain binding; Chuck E. Cheese’s explicit reuse restriction still prevents publication of its mark. Tidal Wave’s trademark ownership notice is recorded. Asset provenance, review dates and usage notes live in the existing central catalog.

The separate [unresolved asset backlog](../docs/provider-branding-unresolved.json) tracks **80 businesses: 79 pending, one restricted**. Autobell’s two currently referenced official CMS PNG URLs returned 410; that is a retrieval gap, not a declaration that editorial use is prohibited. Panera/Chipotle/Givebutter retain their specific delivery/access gaps. `npm run branding:backlog -- --write` refreshes the administrative backlog without advancing factual verification dates. [Updated operating guide](../docs/provider-branding.md).

## Validation and release

- **161 unit/integration tests pass.** New coverage includes concise labels, financial-model distinctions, compact dated offers, unknown economics, participation distinctions and reviewed branding classifications.
- Production-mode and analytics-inactive preview builds pass. SEO/output checks preserve **139 built pages, 112 indexable sitemap URLs, 15 published guides, 22 noindexed placeholders, 156 JSON-LD graphs and 546 local asset references**. Local query/category combinations remain noindex with the fixed base canonical.
- Existing browser regressions pass **23 viewport/date observations**, including Finder, comparison, search, consent, intake, legacy pages and Panera date boundaries. [Results](local-visual-review-v2-regression/results.json).
- Local and actual staging geographic suites pass **38 viewport checks / 15 ZIP scenarios** each, including unsupported/out-of-market ZIPs, temporary lookup failure and no-JS fallback. [Local](local-visual-review-v2-qa/results.json), [staging](local-visual-review-v2-staging-regression/results.json).
- The dedicated second-review suite passes **14 interaction/visual checks** locally and on staging in **Mac Chrome (`MacIntel`)**, covering delayed handoffs, default/reduced motion, invalid ZIP focus, native history, deferred keyboard selection, Escape/Tab/typeahead, pointer changes, bounded/scrolling menus, filters/counts and 390/820/1280/1440px layouts. No page errors or horizontal overflow. [Local](local-visual-review-v2-interactions/results.json), [staging](local-visual-review-v2-staging/results.json).
- Worker validation passes **112 indexable pages, 39 legacy routes and 78 direct 301 variants**, robots/canonical rules and genuine 404s. Staging smoke checks verify noindex headers, disallowing robots, inactive analytics, canonical consistency and exact build identity. `/status`: **`3f06e245` / preview**; footer: **`0.0.1.3f06e245`**. Staging Worker version: **`bf3b4fb0-c2d0-47f4-8e29-aca053c46c38`**. [Deployment receipt](local-visual-review-v2-staging-receipt.json).

Provider YAML, all normalized geographic records, original Wake research and public ZCTA data are **byte-unchanged from `589b71f`**. Geographic inventory remains 55 records / 15 supported programs across 12 businesses and four business categories; no location participation or territory boundary was fabricated. Existing fees, economics, source provenance and factual verification dates are preserved. Branding categories affect presentation, not eligibility or matching.

Production deployment metadata compared equal before/after. **No merge, push or production deployment.** No new dependencies, lockfile changes, paid services or accounts. Local search payload: 190,033 bytes / 29,917 bytes gzip; all logos remain local. Unrelated branches, worktrees and the existing stash are preserved.

## Remaining limits and recommendation

**Ready for owner staging review.** Geographic coverage is still an incomplete Wake pilot; some valid postal ZIPs have no Census ZCTA, and unknown participation/terms still require direct confirmation. Eighty businesses use category icons while official assets remain unresolved. Mixed/unclassified businesses use the general fundraising icon. Interactive matching requires JavaScript; no-JS visitors retain truthful national links and the substantive Wake hub. Browser/keyboard checks do not constitute formal assistive-technology certification.

After acceptance, promote only through a separately authorized production build/release. Do not deploy the analytics-inactive staging artifact directly to production.
