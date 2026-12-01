# Local Fundraising Phase 1 and branding — production release

**Verdict: GO. Released November 30, 2026.**

Production: [FundraisingDirectory.net](https://fundraisingdirectory.net/) · [Local discovery](https://fundraisingdirectory.net/providers/local/) · [Wake County pilot](https://fundraisingdirectory.net/local/wake-county-nc/).

| Release identity | Value |
| --- | --- |
| Full serving commit | **`4798765e667e79284cb183b29ffd64c051575d0e`** |
| Short serving SHA | **`4798765e`** |
| Approved runtime merge | `114e54b5e13f262463ad11a251333208dab51f39` |
| Approved staging runtime | `b38fcc76d7034c9eeb80df72f5a0df88ea247e7b` |
| Approved refinement report | `a928858f997fa5272fda2b672a48cf667a1f482f` |
| Previous production | `e3a7cf4f97bbad3750270d92fb3994e6891e3094` |
| Cloudflare active version | `68b9a016-81f5-4a60-b73a-de755de00a46` |
| Active deployment | `a2c66914-e6e8-48a5-b55e-33ae9c427847` — **100% traffic** |
| Build | [Cloudflare Workers Builds — success](https://dash.cloudflare.com/9eca24c8b8a31ef5146e49fb77524086/workers/services/view/fundraisingdirectory-net/production/builds/0d19a686-6e69-4b7d-acf7-04db9210f2c6) |

## Preflight and promotion

The feature branch was clean. After fetching, local `main` and `origin/main` both matched the stated previous production baseline; there were no intervening changes. Staging returned `b38fcc76`, and all 84 profiles, 85 logo checksums and the exact program/location payload matched the approved checkout.

The approved feature, release documentation and read-only production verification tooling were merged into main with the established non-fast-forward workflow and pushed to `origin/main`. Cloudflare Workers Builds deployed the merge successfully. One **verification-only follow-up** corrected a robots-check false positive: Cloudflare’s intentional training-bot exclusions were being mistaken for a general crawler block. General search crawling was already allowed. The follow-up changed release checks/tests only; it did not change the approved site source or robots policy. Its build succeeded, and all final live checks ran against the serving SHA above.

`main`, `origin/main` and production agree on `4798765e`. Unrelated branches, worktrees and the existing stash were preserved. No dependencies, lockfile, business facts, geographic records, logo bytes or factual verification dates were changed during release. Operating guides and the project backlog record Phase 1 and centralized branding as released. This final report and live evidence are retained on `codex/local-fundraising-release-closeout`, without another main push or deployment.

## Validation results

| Check | Result |
| --- | --- |
| Full unit/regression test suite | **173 passed, zero failures** |
| Production build | **Passed**, 139 pages; review gallery omitted |
| SEO release/output gates | **Passed**; 112 sitemap URLs, 15 published guides, 22 noindexed placeholders preserved |
| Live routing | **Passed**; all 112 indexable pages, 39 legacy routes, 78 one-hop redirect variants, query canonicals and genuine 404s |
| Hosted branding | **84/84 authentic logos**, 85 exact file hashes; all 84 provider profiles reference their canonical assets |
| Geographic/program integrity | **55 records** and complete source-backed payload match the approved build; 46 local formats and 18 separately eligible national formats retained |
| General live browser suite | **23 viewport/date observations**, including Finder, comparison, global search, calculator, intake and consent |
| Local live browser suite | **38 viewport checks / 15 ZIP scenarios**, including Wake communities, adjacent counties, out-of-market and unsupported ZIPs |
| Live interaction suite | **14 checks**, including keyboard selectors, category filters, history and asynchronous handoffs |
| Live card acceptance | **6 checks** across desktop/tablet/mobile, aligned regions, 9rem × 3.5rem marks, contrast, single distances and visible keyboard focus |

## Live acceptance

- Homepage and navigation expose local discovery; ZIP **27610** and radius **50 miles** are the defaults. Enter submission and homepage/Finder links land at populated results. Explicit URL state and browser history work.
- Program/location selectors update Maps addresses, distance, participation status, booking links, eligibility, verification dates and local financial overrides. Unconfirmed participation stays separate from confirmed nearby opportunities. Category filters and counts work.
- Financial terms retain sales/proceeds/donation/profit distinctions and full conditions. Panera’s upcoming/active/expired boundaries were exercised at November 30, December 1, December 21 and December 22, with truthful no-JS fallback. Seasonal offers remain separate from standard terms.
- The navy limited-pilot notice and incomplete-coverage explanations are prominent. Outside-market searches retain useful national alternatives without implying verified local coverage.
- The directory, general Finder, comparison, global search and Candy-page calculator work. Get Listed submission was intercepted; no email or external message was sent.
- Desktop, tablet and 390px mobile layouts passed, including long names, contrasting logos and location dropdowns. No unexpected page errors, browser console errors, broken logo assets or horizontal overflow were found in the checked flows.
- GA4 consent prevents requests before consent/after decline, requests the loader on grant, and disables/removes analytics cookies on revocation. Google requests were intercepted during testing, avoiding QA analytics events.
- [`/status`](https://fundraisingdirectory.net/status) reports **`4798765e` / `production`**; footer is **`0.0.1.4798765e`**. [`/branding-review/`](https://fundraisingdirectory.net/branding-review/) returns **404**. Production has no staging-wide noindex header, retains the correct sitemap/canonicals and preserves intentional managed training-bot restrictions.

Evidence: [deployment receipt](local-phase1-release-production/deployment.json), [asset/profile/data verification](local-phase1-release-production/release-verification.json), [browser](local-phase1-release-production/audit/results.json), [local scenarios](local-phase1-release-production/local/results.json), [interactions](local-phase1-release-production/interaction/results.json), [card measurements](local-phase1-release-production/card/results.json). Screenshots: [navy pilot/default controls](local-phase1-release-production/interaction/desktop-search-pilot.png), [desktop cards](local-phase1-release-production/card/1440-results.png), [mobile cards](local-phase1-release-production/card/390-results.png).

## Remaining limitations and follow-ups

Coverage remains a Wake County pilot, with incomplete participating-location research and three unresolved mobile operators. ZIP-centroid distances are approximate; some postal ZIPs have no Census area. Existing participation, coordinate and program-source caveats remain visible and are not resolved by deployment.

The six documented logo-usage conditions remain open for owner review: Bojangles, Charleston Wrap, Chuck E. Cheese, Every.org, Give InKind and Jason’s Deli. Integration follows the recorded owner direction and does not assert permission or affiliation. Jason’s current main-header delivery remains inaccessible to automated checking; the authentic official-flyer mark remains sourced. Panda Express publisher/Ambassador eligibility and compensation, and other potential referral arrangements, remain unconfirmed; no affiliate claims or links were added. Preserve source-alert review and actual verification dates during monitoring.

Browser coverage used macOS Chrome with responsive emulation, not physical-device Safari or a full assistive-technology certification. Direct Cloudflare build-log API access was unavailable with the existing token; successful full-commit GitHub checks, active Cloudflare version mapping and live SHA/content verification establish deployment success.

No material production regression was found and no rollback was needed. The previous stable rollback version remains `cedafadb-60a1-4bc9-9925-417397d8197d`. **Final release verdict: GO.**
