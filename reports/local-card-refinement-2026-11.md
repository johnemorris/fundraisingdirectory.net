# Local fundraising card refinement — November 30, 2026

The approved stacked card design is deployed to [staging local results](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27610&radius=50#local-results), SHA **`b38fcc76d7034c9eeb80df72f5a0df88ea247e7b`**. Baseline: staging `893bc36e`, report commit `5656133`. Branch: `codex/local-fundraising-phase1`.

## Changes

- Centered authentic logos above business names. Reusable BrandLogo `card`, `compact` and `profile` sizes preserve aspect containment, contrast surfaces and load-failure behavior; established consumers retain their default size. Local logo frames are uniformly **9rem × 3.5rem**. Frame padding is smaller; original artwork, colors and intrinsic clearspace are unchanged.
- Six shared grid tracks align headers, program information, locations, financial summaries, disclosures and bottom CTAs within each card row. Names wrap at word boundaries, with clean default links and visible hover/focus states. Secondary copy, addresses and Last checked dates remain readable; dates stay directly above the bottom CTA. Unnecessary dividers are removed.
- Every card has a Location heading. Distance appears once beside the selected location; the global note explains approximate ZIP-centroid straight-line measurement. Google Maps addresses and the existing keyboard-operable location selector retain all location-specific terms, eligibility, booking links and dates.
- Financial benefits receive larger teal emphasis, with a compact dark-teal treatment for lengthy sourced narratives. Labels distinguish qualifying sales/ticket sales, donations, proceeds and profit models using normalized terms and explicit source basis. Material uncertainty remains visible; complete original conditions remain in the disclosure. Seasonal offers have a separate block, dates and current/upcoming status; expired offers remain absent from headline summaries.
- The orange results-heading box came from the global `:focus-visible` control rule applying to a programmatically focused `tabindex=-1` heading. That heading now retains actual focus and a short teal marker. Controls and business links keep visible keyboard focus. ZIP defaults, category filters, navy pilot notice, browser history and direct homepage/Finder result handoffs remain intact.

All **84 authentic logo records and asset bytes**, provider/program content, geographic records, provenance and verification dates are unchanged from `5656133`. No logo reacquisition, dependency or lockfile change occurred. Styling remains component-scoped SCSS with rem dimensions.

## Before/after measurements

Measured the same 12 nearby business cards for ZIP 27610 / 50 miles at a fixed **November 30, 2026, noon UTC** browser clock. Values are CSS pixels with a 16px root size. Before is the accepted staging baseline; after is the final deployed staging build. [Machine-readable measurements](local-card-refinement-measurements-2026-11.json).

| Width | First card before → after | Median of 12 before → after | Maximum before → after |
| --- | --- | --- | --- |
| Desktop 1440px | 712 → **680.1** | 660.9 → **661.7** | 712 → **694.2** |
| Tablet 820px | 712 → **679.1** | 649.9 → **619.6** | 712 → **694.2** |
| Mobile 390px | 612.9 → **579.8** | 627.6 → **596.9** | 712 → **679.1** |

All 12 measured headers are **88.7px high**, with **144 × 56px logo frames** at every tested width. Region tops and CTAs align within 1px per row. The first row is 32–33px shorter; tablet/mobile median reductions are about 30px. Desktop median is effectively unchanged (+0.8px), rather than claiming every card became shorter. Richer source content still determines each row’s shared height.

| Screenshots | Before | Final staging |
| --- | --- | --- |
| Desktop results | [Before](local-card-refinement-before/1440-results.png) | [After](local-card-refinement-after/1440-results.png) |
| Tablet results | [Before](local-card-refinement-before/820-results.png) | [After](local-card-refinement-after/820-results.png) |
| Mobile results | [Before](local-card-refinement-before/390-results.png) | [After](local-card-refinement-after/390-results.png) |
| Contrasting logo/card | [Before](local-card-refinement-before/390-contrasting-logo.png) | [After](local-card-refinement-after/390-contrasting-logo.png) |

Full nearby-card captures and measured region offsets accompany the before/after directories. Final `after` artifacts are copied from the identical staging acceptance run, whose JSON records the staging origin.

## Validation

- **171 tests passed**, zero failures, including new financial-label and narrative-uncertainty checks.
- Exact-SHA production and preview builds passed: **139 / 140 pages**. The review gallery remains excluded from production builds. Branding validation passed: 84 businesses with logos, 85 registered files.
- SEO release/output checks passed: 112 sitemap URLs, 15 published guides, 22 noindexed placeholders preserved. Local data remains 55 location/territory records and the same 190,033-byte payload.
- Local Worker validation passed: 112 indexable routes, 39 legacy routes, 78 one-hop redirect variants, canonical/query handling, robots/sitemap and genuine 404s.
- Existing general browser suite passed: 23 viewport/date observations plus consent, Finder, comparison, search, intake, Panera before/during/after boundaries and no-JS behavior.
- Existing local suite passed: 38 viewport checks and 15 ZIP scenarios; location/program switching, local overrides and failed-image fallback preserved.
- Existing interaction suite passed locally and on staging: **14 checks**, including keyboard location selection, category filters, history and asynchronous homepage/Finder handoffs.
- New visual acceptance suite passed on staging: **six checks** across 1440/820/390px, equal frames, aligned regions, single distances, Location headings, long-name wrapping, heading/control focus, logo size variants, location switching and size-appropriate WCAG text contrast. No horizontal overflow or page errors found.
- Shared branding browser suite passed on staging: **18 checks**, including all 84 logos, provider profiles, search, comparison, Finder, seasonal consumers, gallery filters and responsive behavior.

## Staging isolation and limitations

[Deployment receipt](local-card-refinement-staging-receipt-2026-11.json) records staging Worker version **`6426dfa1-fdf6-42a2-9db7-51bf19dbe770`**, `/status` short SHA `b38fcc76`, matching footer, noindex/disallow-all controls and inactive preview analytics. Production deployment records are identical before/after. No merge, push or production deployment occurred; unrelated branches, worktrees and stash were preserved. The final report/evidence commit does not change the deployed runtime.

Cards within a row still share the height required by its most detailed program, so some alignment space is intentional. Native logo clearspace can produce different optical weight inside equal frames; artwork was not cropped or stretched. QA used macOS Chrome with viewport emulation, not physical-device Safari or a full assistive-technology certification.

**Recommendation:** ready for owner staging visual review. Production promotion remains a separate approved release.
