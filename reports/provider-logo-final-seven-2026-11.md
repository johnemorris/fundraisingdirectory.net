# Remaining seven official logos — November 29, 2026

**84/84 canonical businesses now render authentic locally hosted logos.** The seven requested businesses are integrated; there are zero unavailable assets or generic-icon substitutions for normal logo rendering. The other 77 branding records, acquisition records and existing asset bytes are unchanged from report commit `d77a21d` ([scope evidence](provider-logo-final-seven-scope-2026-11.json)).

Deployed staging SHA: **`893bc36e3b34e6184139af8402287b54217b7332`** on `codex/local-fundraising-phase1`. [Staging gallery](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/branding-review/) · [local discovery](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27610&radius=50#local-results) · [complete local gallery](provider-brand-gallery-2026-11.html).

## Official sources and individual dispositions

All seven main websites were revisited. Where automated access remained challenged, accessible official business resources supplied the artwork; no challenge bypass, new account or third-party logo service was used. Six existing optimized assets were reused unchanged. Harris Teeter’s older contact-portal logo was replaced with its current market identity.

| Business / official page | Official asset source | Integration and remaining restriction |
| --- | --- | --- |
| [Bojangles](https://bojanglesfranchising.com/) | [Official franchise-site PNG](https://bojanglesfranchising.com/wp-content/uploads/2023/03/Bojangles-red-1.png) | Red business wordmark remains displayed on the revisited official site. [Terms](https://bojangles.com/terms-of-use/) contain an express prior-permission condition for marks; retained for owner review. |
| [Charleston Wrap](https://www.registercw.com/registrant/registration) | [Official registration-header PNG](https://www.registercw.com/_next/static/media/logo-black.156eb8c5.png) | Current official registration header confirmed. [Terms](https://charlestonwrap.com/terms-conditions/) restrict reproduction/display beyond permitted uses; recorded separately. |
| [Chuck E. Cheese](https://www.chuckecheese.com/) | Homepage inline SVG, `svg.cec-logo` | Current header re-exported and visually checked. Navy backing preserves its original white lettering and full-color character without recoloring. [Copyright/trademark conditions](https://www.chuckecheese.com/copyright-and-trademarks/) remain recorded. |
| [Every.org](https://blog.every.org/) | [Official blog-header CDN PNG](https://res-4.cloudinary.com/everydotorg/image/upload/q_auto/v1/ghost-blog-images/dmxobe54qj4fg6a2giow.png) | Official blog header rechecked; dark surface preserves white lettering. [Terms](https://www.every.org/terms) contain an express reuse condition; recorded separately. |
| [Give InKind](https://help.giveinkind.com/en/) | [Official help-header CDN PNG](https://downloads.intercomcdn.com/i/o/166174/ebe151e0ca16de1bbd700dcd/f7a5ab70bc05729f8970b344efcecd3f.png) | Official help-center identity rechecked; dark backing retained. [Terms](https://www.giveinkind.com/terms-service) distinguish website access from permission for content/logo reuse; recorded separately. |
| [Jason’s Deli](https://www.jasonsdeli.com/) | [Official May 2025 flyer PDF](https://a.storyblok.com/f/303518/x/00187a3e5d/teacher-appreciation-flyer-may-2025.pdf) | Reused the authentic red oval mark previously extracted intact from the official flyer. Homepage automated access remains challenged, so a newly rendered header could not be independently compared; no contrary official identity was found. [Terms](https://www.jasonsdeli.com/terms-and-conditions/) contain an express third-party IP-use condition; retained separately. |
| [Harris Teeter official Cary store page](https://www.harristeeter.com/stores/grocery/nc/cary/stonebridge-village/097/00331) | [Parent-company CDN SVG](https://www.kroger.com/content/v2/binary/image/harristeeterlogo-white--harristeeterlogo-white.svg) | Current white “Your Neighborhood Market” identity resolves the previous currency gap. Original vector paths/colors/proportions retained; only oversized transparent export canvas reduced, with margin and raw-source hash/crop provenance recorded. Dark backing supplies contrast. No usage-specific restriction identified in this acquisition. |

The six restrictions are **usage-review items, not missing/low-quality assets**. Integration follows the owner’s explicit editorial-identification direction; no permission, affiliation or endorsement is asserted. The [ledger](../docs/provider-logo-acquisition.json), canonical usage metadata and [separate six-item usage-review list](../docs/provider-branding-unresolved.json) retain the conditions and decision. There are no unresolved technical asset blockers; Jason’s current-header delivery remains the specific source-verification limitation above.

## Focused implementation

Existing canonical branding records and BrandLogo consumers remain in place. Seven primary files total **63,443 bytes**; the complete public inventory is 85 files (84 primary marks plus Culver’s existing alternate), **1,787,751 bytes**. SVGs were sanitized, images fully decoded and checksums/dimensions validated. No dependency or lockfile change was made. Provider/program facts, geographic records, source verification dates and unrelated work were preserved.

The gallery now distinguishes integrated logos from usage conditions and offers a six-business restriction filter. `/branding-review/` is injected only in development/preview builds: **production builds contain no review route**, with an enforced build-output check. The standalone owner report also stays outside public assets. Existing missing-file category-icon fallback remains available for actual load failures.

## Validation and release evidence

- **169 tests passed**, zero failures, including 84 integrated assets, preserved restriction records, owner-directed decisions and Harris Teeter’s current-source provenance.
- Branding validation: **84 businesses, 84 with logos, 85 registered public files**.
- Exact-SHA production-mode build passed: **139 pages**, review gallery absent. Preview build passed: **140 pages**, gallery present, analytics inactive.
- SEO release checks passed: 112 sitemap URLs, 15 published guides and 22 noindexed placeholders unchanged; gallery excluded from sitemap.
- Local Worker checks passed: 112 indexable pages, 39 legacy routes, 78 one-hop redirect variants, robots/canonicals/404. Production-mode gallery URL returned genuine 404 locally.
- Existing general browser suite: 23 viewport/date observations plus consent, Finder, comparison, search, intake, Panera boundaries and no-JS checks passed.
- Existing local suite: 38 viewport checks and 15 ZIP scenarios passed. Interaction suite: 14 checks passed locally and on staging.
- Logo browser suite: **18 checks passed locally and on staging**; all 84 marks decode, all seven provider profiles render actual logos, restriction filter shows six cases, dark backings are correct, old review-asset URLs return 404, and desktop/mobile layouts have no overflow or page errors.

Screenshots: [the seven integrated logos on staging](provider-logo-final-seven-staging-qa/remaining-seven-logos.png), [desktop gallery](provider-logo-final-seven-staging-qa/desktop-gallery.png), [mobile gallery](provider-logo-final-seven-staging-qa/mobile-gallery.png), [mobile local results](provider-logo-final-seven-staging-qa/390-consumer-1.png). Machine-readable results accompany each QA directory.

[Deployment receipt](provider-logo-final-seven-staging-receipt-2026-11.json): staging Worker version `18694453-e926-484b-92c1-c434663395d5`, deployment `b2b5c45d-5e45-4345-aabf-cf30b2408149`; `/status` and footer show `893bc36e`. Staging retains global noindex headers and disallow-all robots. Production deployment records are identical before/after, and the live production `/branding-review/` returns **404**. No merge, push or production deployment occurred. The final report/evidence commit does not change the deployed runtime.

**Recommendation:** ready for owner staging review with complete logo coverage. Keep the six documented usage conditions on the separate owner-review list and retain Jason’s Deli’s header-delivery limitation for a future source check. Production promotion requires a separate owner-directed release.
