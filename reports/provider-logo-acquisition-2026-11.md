# Provider logo acquisition and staging review — November 29, 2026

All **84 canonical businesses** were processed and authentic official artwork acquired. **77 now render actual logos**, up from four; **seven acquired marks remain outside visitor assets pending owner review**. No business was left as an unexplained acquisition failure. Missing media kits, published guidelines or affirmative permission did not automatically disqualify official-site artwork.

- Branch: `codex/local-fundraising-phase1`; baseline `d459eca3ebccef8e35dd7ed93c3ddf8fc4901332`.
- Deployed implementation: **`eaa4d0a4090bfd556b378c8f52fcbdff24c3f2e9`**.
- [Staging local discovery](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27610&radius=50#local-results).
- [Staging acquisition gallery](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/branding-review/) — all 84 businesses/statuses, 77 public logos, seven category icons.
- [Complete local owner gallery](provider-brand-gallery-2026-11.html) — **all 84 actual acquired logos**, including the seven review-only marks. This standalone embedded-image artifact is deliberately excluded from deployment.
- [Acquisition ledger](../docs/provider-logo-acquisition.json), [seven-item backlog](../docs/provider-branding-unresolved.json), [operating workflow](../docs/provider-branding.md), [deployment receipt](provider-logo-staging-receipt-2026-11.json).

## Inventory, provenance and delivery

| Measure | Before | After |
| --- | ---: | ---: |
| Canonical businesses | 84 | 84 |
| Businesses displaying actual hosted logos | 4 | 77 |
| Authentic acquired primary assets | Previously four integrated | 84 |
| Unresolved publication decisions | 80 | 7 |
| Businesses with no authentic acquired asset | — | 0 |

The primary set contains **45 SVGs and 39 lossless WebPs**. The 84 prepared originals total **2,548,996 bytes**, reduced to **1,756,888 bytes** (31.1% smaller). Public delivery contains 78 files, including Culver’s existing alternate PNG, totaling **1,724,308 bytes**. These are aggregate inventory sizes, not the cost of a single page load; BrandLogo images retain lazy loading. The largest individual logo is Zaxby’s at 222,886 bytes, below the 250,000-byte limit. [Per-brand optimization evidence](provider-logo-optimization-2026-11.json) records the measurements.

All source visits, asset URLs, acquisition dates, actual conditions, hashes and transformations are recorded per business. Official header images, inline SVG markup, CSS artwork, official CDN/media sources and exact official sprite/PDF extractions were used. No logo aggregator, invented logo, AI output, recoloring or external hotlink was introduced. Source artwork was visually reviewed before and after optimization. Normalized mean RGB difference on equal review canvases is at most 0.62%; full decoded integrity and visual contact sheets provide separate checks.

Notable recoveries: Panera, Chipotle, Givebutter and Autobell’s earlier retrieval gaps are resolved. DonorsChoose uses its supplied high-resolution media mark. DICK’S was extracted from the official brand sprite; Jason’s Deli from its official flyer. Zaxby’s corporate routes challenged automated access, so its actual current mark was obtained from the official licensed franchisee Avants Management Group; that distinction is recorded. Booster’s official site now supplies Boosterthon identity; Snap! Raise’s official site supplies Snap! Mobile corporate identity. Neither was redrawn to match an older provider name.

## Individual exceptions requiring owner review

All seven have acquired, optimized artwork in `brand-review-assets/` and appear in the complete local gallery. Visitor pages retain category icons. Source links and exact observations are in the ledger; these are identified restrictions/questions, not a blanket legal conclusion.

| Business | Reason public logo remains withheld | Next action |
| --- | --- | --- |
| Bojangles | Express prior written permission requirement for its marks | Owner review of recorded condition |
| Charleston Wrap | Reproduction/display restricted beyond permitted site uses | Owner review of recorded condition |
| Chuck E. Cheese | Express restriction on reproduction/display without authorization | Owner review of recorded condition |
| Every.org | Express reuse/download restriction | Owner review of recorded condition |
| Give InKind | Terms distinguish website access from permission for logo/content use | Owner review of recorded condition |
| Jason’s Deli | Express restriction on third-party use of its intellectual property | Owner review of recorded condition |
| Harris Teeter | Official contact portal supplies older artwork; official refresh announcement establishes an identity-currency question | Confirm current primary identity; **not classified as a licensing prohibition** |

No outreach was sent, accounts created, permissions claimed or unapproved affiliate links added.

## Architecture and repeatable workflow

The existing canonical branding catalog and BrandLogo component remain the only runtime branding system. Provider/program/location records do not duplicate artwork. Local cards, directory cards, profiles, Finder, comparison, global search, homepage featured and seasonal components inherit the acquired logos through the existing shared component/templates. Aspect ratios, light/dark surfaces, decorative/standalone alt behavior and category-icon load-failure fallbacks are preserved.

New `branding:discover` saves official-site candidates and provenance for human review; it never publishes automatically. `branding:acquire` defaults to a dry run, requires explicit reviewed candidates, sanitizes SVGs, optimizes images and validates the entire proposed catalog before writing. Full-inventory and reviewed incremental `--update` modes support future additions. Superseded managed formats are pruned, including review-only formats. `branding:gallery` regenerates the complete local artifact; `branding:backlog` distinguishes acquired-but-held assets from retrieval failures.

SVGs lose active content and remote dependencies; official CSS presentation is resolved without redrawing paths. Raster encoding is lossless, with proportional high-quality reduction where necessary. Validation checks full decoding, dimensions, nonempty alpha, animation, checksum, registered paths and duplicate assets. The existing locked Sharp/SVGO toolchain is reused: **no new dependency, lockfile change, paid service or runtime vendor request**. Review-only artwork and the standalone owner artifact are absent from `dist`; all seven review-asset URLs return 404 on staging.

## Validation and visual evidence

| Validation | Result |
| --- | --- |
| Full `npm test` | **168 passed, zero failures**; seven new targeted logo/security/integrity tests |
| Branding validation | 84 canonical businesses, 77 with reviewed logos, 78 public files |
| Production-mode build with local synthetic analytics ID | Passed; consent browser regression passed; never deployed |
| Exact-SHA preview build | Passed; 140 pages, preview analytics inactive |
| SEO release/output checks | Passed; 112 sitemap URLs, 15 guides, 22 noindexed placeholders preserved |
| Local Worker links/redirects | 112 indexable routes, 39 legacy routes, 78 direct 301 variants, canonical/robots/sitemap/404 checks passed |
| Existing audit browser suite | 23 viewport/date observations plus Finder, comparison, search, intake, GA4 consent, Panera boundaries and no-JS checks passed |
| Existing local discovery browser suite | 38 viewport checks and 15 ZIP scenarios passed |
| Existing visual interaction suite | 14 checks passed locally **and on staging** |
| New logo browser suite | 17 checks passed locally **and on staging**; all 84 owner assets decode, 77 visitor logos render |
| Repeatable discovery smoke test | Official Panera page visited; 19 candidates saved without catalog mutation |
| Visual inspection | All 84 optimized identities reviewed in four contact sheets; desktop and 390px mobile surfaces inspected |

ZIP regression includes Wake Forest, Rolesville, Raleigh, Cary, Apex, Garner, Knightdale, Zebulon, Wendell and Holly Springs; adjacent Durham/Johnston; out-of-market 10001; unsupported 27588/00000; invalid text; defaults and explicit URL state. Location switching, participation warnings, approximate distances, category filters, browser history and asynchronous homepage/Finder handoffs remain intact. No horizontal overflow or application page errors were found in the checked surfaces.

Screenshots: [staging desktop gallery](provider-logo-staging-qa/desktop-gallery.png), [staging mobile results](provider-logo-staging-qa/390-consumer-1.png), [staging desktop results](provider-logo-staging-qa/1440-consumer-1.png), [mobile location selector](provider-logo-staging-interactions/mobile-location-options.png). Complete acquired-logo contact sheets: [1–24](provider-logo-qa/owner-all-1-24.png), [25–48](provider-logo-qa/owner-all-25-48.png), [49–72](provider-logo-qa/owner-all-49-72.png), [73–84](provider-logo-qa/owner-all-73-84.png). Machine-readable results are in the corresponding QA directories.

## Staging isolation and release recommendation

Staging Worker version **`9c62a90d-6f79-4431-aaf3-140ae3bc7ad1`**, deployment `5431ed64-84df-4b17-8af9-d3fa5dd3c253`, serves `/status` version `eaa4d0a4` and footer `0.0.1.eaa4d0a4`. Staging retains global noindex headers and disallow-all robots; the review route is independently noindexed and excluded from the sitemap. The synthetic local analytics ID is absent.

Read-only before/after Cloudflare deployment records are identical for production: deployment `ea5c1112-2764-416b-a914-52f94eafcce1`, version `cedafadb-60a1-4bc9-9925-417397d8197d`. No merge, push or production deployment occurred. Existing provider facts, location/territory records, geographic data and original Wake County research are byte-unchanged from the baseline. Unrelated worktrees, branches and stash were preserved. The final evidence/operations report commit does not change the deployed runtime.

**Recommendation:** ready for owner staging review with 77 integrated businesses and seven clearly documented icon fallbacks. Production promotion remains a separate owner-approved release. Browser evidence covers Mac Chrome at desktop/mobile sizes and the accepted keyboard selector behavior; it is not a claim of exhaustive device, browser or assistive-technology certification. Logos and policies can change after acquisition; dates record real reviews and never automatically advance provider verification.

Highest-impact remaining actions: review the six express usage restrictions; resolve Harris Teeter’s current primary identity; then approve the staging visuals and schedule a separate production release with ordinary source/identity monitoring.
