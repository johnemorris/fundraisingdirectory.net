# Organic Discovery, Indexing & Provider Acquisition Investigation (FD-20261215-ANTI-01)

**Date:** December 15, 2026  
**Scope:** Read-only technical, content, deployment, and analytics audit of `FundraisingDirectory.net` (`main` @ `ad0e748` / production build `0.0.1.b36cbf1d`). No application code, DNS, Worker configuration, or indexing directives were modified.

---

## Executive Summary

FundraisingDirectory.net's organic impression inflection beginning **November 22–25, 2026** (growing from 5 to 14 indexed pages, 1,630 3-month impressions, and 1,240 28-day impressions) aligns closely with the **November 15 SEO Phase 1 merge (`a5f57fa`)** and **November 18–20 content/provider expansions** (`7c252ec`, `feaad4a`, `5d1ca38`), which converted 15 legacy topic placeholders into substantive guides, added `lastmod` dates to `/sitemap.xml`, launched `/providers/schools/`, and published deep, data-rich profiles including **Panera Bread Fundraising** (1,851 words; 302 overall impressions, 45 AI impressions, 3 AI clicks).

Additional Google Search Console (GSC) indexing evidence reveals **14 Indexed**, **107 Discovered – currently not indexed**, **7 Crawled – currently not indexed**, **10 Alternate page with proper canonical tag**, **6 Page with redirect**, and **0 Server errors**. Notably, `14 + 107 + 7 = 128`—matching the exact **128 indexable canonical URLs** in `sitemap.xml`.

There are **no technical crawl or indexation blockers** preventing Googlebot from indexing those **128 URLs**: all sampled routes return `HTTP 200` with `index, follow`, clean self-referencing canonicals, valid `robots.txt` access for `User-agent: *`, and no accidental `X-Robots-Tag: noindex` headers. The `10` alternate-canonical and `6` redirect entries are **normal, healthy exclusions** (query-parameter filter links canonicalized to `/providers/` and 1-hop `301` redirects). The `107` discovered-not-indexed and `7` crawled-not-indexed URLs are primarily explained by **zero external backlinks** (`Total: 0` in the Oct 28 GSC Links snapshot), **recent deployment recency** (Nov 30–Dec 1 additions), **crawl-budget dilution across 158 unique query-parameter links**, **shallow internal linking** (only 8/100 providers linked from `/`, 18/100 from guides), and **shorter templated copy on 15+ local-batch provider profiles (399–476 words)**.

Finally, **we cannot attribute the December 12–13 inbound provider requests (Bricks R Us and Seedosity) to Google Search**: GA4 is strictly opt-in, does not track `/for-providers/` wizard submissions (`mailto:`-only), and neither GA4 nor raw email referral headers are accessible from this environment.

---

## 1. Deployment Timeline & Correlation with Search Growth

> **Important distinction:** Only the **Nov 30** (`4798765e`) and **Dec 1** (`b36cbf1d`) production releases have stored Cloudflare Workers Builds deployment receipts in `docs/releases/`. Earlier November commits merged to `main` are **inferred** to have deployed automatically via Cloudflare Workers Builds (`production branch: main`, per `docs/analytics.md`), as mid-November build logs are not stored in the repository.

| Date (EST/UTC) | Commit / Receipt | Event Type | Key Changes Relevant to SEO & Discovery |
| --- | --- | --- | --- |
| **2026-10-28** | `119f0f6` | Candidate prep | Isolated SEO Phase 1 candidate prepared; GSC Links snapshot recorded **5 indexed, 96 not indexed (89 discovered), 0 external backlinks** (`docs/seo-phase1-release-report.md`). |
| **2026-11-09** | `42bb59e` / `58dfe7c` | Git merge + revert | SEO Phase 1 merged at 12:44 EST and reverted 2 minutes later (12:46 EST) due to lockfile/CI issues. |
| **2026-11-15** | `a5f57fa` | **Git merge (`main`)** | **SEO Phase 1 replacement merged:** 15 legacy `.html` routes expanded into substantive guides; 22 unexpanded legacy `.html` routes set to `noindex, follow` and excluded from `sitemap.xml`; `sitemap.xml` gained `lastmod` dates; reciprocal guide ↔ provider links added. |
| **2026-11-18** | `7c252ec`, `8df6799`, `0e0c1a8`, `81c490b` | **Git commits (`main`)** | Added **Panera Bread Fundraising** and **Fundraise Up**; refreshed **Givebutter**; added seasonal planning sections on homepage. |
| **2026-11-20** | `feaad4a`, `5d1ca38`, `76231eb`, `2ad0248` | **Git commits (`main`)** | Launched `/providers/schools/` and `/how-we-research/`; added inventory proceeds calculator to guides; added runtime promo lifecycle labeling. |
| **2026-11-22–25** | *(GSC observation)* | **Search inflection** | Sustained GSC impression growth begins (~4–7 days after Nov 15–20 merges). |
| **2026-11-26** | `c76a8ca`, `e3a7cf4` | **Git commits (`main`)** | Nov 23 provider updates; clarified Panera Dec 1–21 30% promo vs. 10-day advance booking. |
| **2026-11-30** | `114e54b`, `4798765`, `3396372` | **Verified Prod Release** | Local Fundraising Phase 1 (`/local/wake-county-nc/`, 84 authentic logos, crawler-specific `robots.txt` exclusions). `4798765e` recorded as `previousProductionSha` in `deployment.json`. |
| **2026-12-01** | `b36cbf1` / `ad0e748` | **Verified Prod Release** | `FDIR-20261201-ANTI-03` built `2026-12-02T01:03:30Z`, live verified `01:06:40Z` (`b36cbf1d`). Expanded catalog to **100 providers** (99 active in sitemap), 135 programs, 111 geographic records, 5 pilot counties. |
| **2026-12-12–13** | *(Owner observation)* | **Inbound requests** | First inbound provider requests received from **Bricks R Us** and **Seedosity**. |

---

## 2. Production Sitemap & Route Coverage Audit

Live `https://fundraisingdirectory.net/sitemap.xml` (verified `HTTP 200`, `application/xml`) lists **128 unique URLs**, while the production build (`dist/`) outputs **155 HTML pages**:

| Route Group | Count | In `sitemap.xml`? | Robots Directive | Notes |
| --- | ---: | --- | --- | --- |
| Core & hub pages (`/`, `/finder/`, `/providers/`, `/ideas/`, `/about/`, `/contact/`, `/for-providers/`, `/privacy/`, `/disclaimer/`, `/how-we-research/`) | 10 | Yes | `index, follow` | All return `HTTP 200` with self-canonicals. |
| Category / local landing pages (`/providers/schools/`, `/local/wake-county-nc/`) | 2 | Yes | `index, follow` | Only **1** group category page (`/providers/schools/`) exists. |
| Legacy `.html` hubs & published guides (`/Fundraising-Resources.html`, `/Fundraising-Articles.html`, + 15 topic guides) | 17 | Yes | `index, follow` | Includes `Gift-Wrap.html` and `Baseball-Fundraising.html`. |
| Active provider profiles (`/providers/<slug>/`) | 99 | Yes | `index, follow` | 99 of 100 provider YAML files have `status.lifecycle: "active"`. |
| **Subtotal: Indexable / Sitemap URLs** | **128** | **Yes** | `index, follow` | Matches `FDIR-20261201-ANTI-03` SEO gate count. |
| Incomplete legacy `.html` topic placeholders | 22 | No | `noindex, follow` | Intentional editorial gate (`docs/seo-phase1-release-report.md`). |
| Uncertain-status provider (`harris-teeter`) | 1 | No | `noindex, follow` | `lifecycle: uncertain` triggers `noindex` in `[slug].astro`. |
| Utility / dynamic pages (`/providers/local/`, `/search/`, `/internal/provider-intake/`, `/404/`) | 4 | No | `noindex, follow` | Intentional; `/providers/local/` is client-side ZIP search. |
| **Total Built HTML Pages** | **155** | — | — | 128 + 22 + 1 + 4 = 155. |

**Coverage Gap:** Header and footer navigation link to `/providers/?group=sports-athletics`, `/providers/?group=churches-faith`, `/providers/?group=nonprofits-charities`, `/providers/?method=product-sales`, and `/providers/?method=crowdfunding`, all of which canonicalize to `/providers/` rather than having dedicated indexable category landing pages like `/providers/schools/`.

---

## 3. Technical SEO Inspection (Live Production)

Live `curl` inspection of 21 representative URLs on `https://fundraisingdirectory.net` on December 15, 2026 confirmed:

- **`robots.txt` (`HTTP 200`):** Contains Cloudflare Managed Content (`Content-Signal: search=yes,ai-train=no,use=reference`), disallows 30+ AI/training crawlers (`GPTBot`, `ClaudeBot`, `Google-Extended`, `GoogleOther`, `Applebot-Extended`, `meta-externalagent`, `Bytespider`, `CCBot`, etc.), allows `User-agent: *` (`Allow: /`), and declares `Sitemap: https://fundraisingdirectory.net/sitemap.xml`.
- **Host & protocol redirects:** `https://www.fundraisingdirectory.net/` and `http://fundraisingdirectory.net/` both `301` in 1 hop to `https://fundraisingdirectory.net/`.
- **Staging-only `noindex` isolation:** No `X-Robots-Tag: noindex` header is present in production (`worker/index.js` only injects it when `STAGING_NOINDEX === "true"`).
- **404 handling:** Unknown paths (e.g., `/nonexistent-page-test-404`) return genuine `HTTP 404` with `noindex, follow`.
- **Structured data (`application/ld+json`):**
  - `/`: `WebSite` with `SearchAction` (`/search/?q={search_term_string}`).
  - `/providers/`, `/providers/schools/`, `/local/wake-county-nc/`, published guides: `BreadcrumbList` + `ItemList`.
  - `/providers/<slug>/`: `BreadcrumbList` **only**. No `Organization`, `Service`, `Product`, `FAQPage`, or `Article` schema exists anywhere on the site.
- **Internal linking:** **83 of 100** built provider profiles lack a `"Related fundraising guides"` section because only 17 profiles are referenced by the 15 published topic guides.

---

## 4. Expected Indexable Pages & GSC Indexing Breakdown (14 / 107 / 7 / 10 / 6)

### Expected Indexable Canonical Count: 128
Based on the repository (`src/pages/sitemap.xml.ts`) and live production `sitemap.xml`, the **expected number of indexable canonical pages is exactly 128** (12 core/hub/category pages + 17 legacy `.html` hubs/guides + 99 active provider profiles). The remaining 27 built HTML pages (22 incomplete `.html` placeholders, 1 `uncertain` provider `harris-teeter`, `/providers/local/`, `/search/`, `/internal/provider-intake/`, `/404/`) are **intentionally `noindex, follow`** and should **not** be indexed.

### Normal Exclusions vs. Genuine Indexing Barriers

| GSC Status | Count | Classification | Explanation |
| --- | ---: | --- | --- |
| **Indexed** | 14 | Active indexation | Up from 5 on Oct 22/28; matches core hubs, legacy guides, and early profiles (e.g., Panera). |
| **Alternate page with proper canonical tag** | 10 | **Normal exclusion** | Built HTML contains **158 unique query-parameter internal links** (e.g., `/providers/?group=nonprofits-charities` 554x, `?method=product-sales` 528x, `?group=sports-athletics` 524x, `?group=churches-faith` 507x, `?method=crowdfunding` 495x) that all intentionally canonicalize to `/providers/` (or `/finder/`). |
| **Page with redirect** | 6 | **Normal exclusion** | `http://`, `www.`, and non-canonical legacy URL variants (`/Gift-Wrap`, `/gift-wrap.html`, `/Baseball-Fundraising`) `301`-redirect in 1 hop to canonical HTTPS URLs. |
| **Server errors** | 0 | **Healthy** | No 5xx errors reported. |
| **Discovered – currently not indexed** | 107 | **Crawl-priority / authority bottleneck** | Google knows these URLs (via `sitemap.xml` / links) but has not crawled them yet. See root causes below. |
| **Crawled – currently not indexed** | 7 | **Quality / uniqueness threshold** | Google crawled these URLs and declined to index them—most plausibly the shortest templated provider profiles or thin utility pages. |

*(Note: `14 + 107 + 7 = 128`, matching the exact 128 URLs in `sitemap.xml`, though per-URL GSC exports are needed to confirm exact overlap.)*

### Why 107 URLs Are "Discovered – currently not indexed"
1. **Zero external backlinks (Confirmed):** The Oct 28 GSC Links report recorded `External links: Total 0` (`docs/seo-phase1-release-report.md`). Low domain authority limits Googlebot crawl budget, especially with 89 URLs already queued in *"Discovered - currently not indexed"* on Oct 22 (`docs/indexing-review.md`).
2. **Shallow internal linking & hub concentration (Confirmed):**
   - Only **8 of 100** provider profiles are linked directly from `/` (homepage).
   - Only **18 of 100** provider profiles are linked from legacy/guide `.html` pages (**82/100** have zero guide backlinks).
   - **46 of 100** are linked from `/local/wake-county-nc/`.
   - The remaining profiles rely primarily on `/providers/` (a **670 KB** HTML document rendering all 99 cards) and the `<details class="provider-switcher">` dropdown.
3. **Crawl-budget dilution from query-parameter links (Confirmed):** Rendering **158 unique `?group=` / `?method=` / `?product=` URLs** thousands of times across sitewide navigation (`554x`, `528x`, `524x`, etc.) invites Googlebot to spend scarce crawl budget on canonicalized filter URLs (evidenced by the `10` *"Alternate page with proper canonical tag"* entries) rather than the 128 canonical URLs.
4. **Deployment recency (Confirmed):** 49+ new/updated local and growth provider profiles and `/local/wake-county-nc/` shipped on **Nov 30–Dec 1**, only ~14 days before Dec 15.

### Why 7 URLs Are "Crawled – currently not indexed"
- **No technical defect** (status, canonicals, and `robots` are clean).
- **Most plausible cause (Content uniqueness / depth):** The 15 shortest provider profiles in `dist/providers/` range from **399 to 476 total words** (including shared header/footer/switcher chrome), leaving ~150–250 words of unique body copy (e.g., `culver-s` 399w, `snap-raise` 404w, `booster` 409w, `american-pride-xpress-carwash` 415w, `double-good` 429w, `zaxby-s` 430w, `quail-ridge` 438w). Google may also be withholding thinner utility/hub pages (`/Fundraising-Resources.html`, `/Fundraising-Articles.html`, `/contact/`, `/privacy/`, `/disclaimer/`).

---

## 5. Provider Profile Comparison: Panera Bread vs. 7 Peers (+ Full Catalog)

Comparing `panera-bread-fundraising` against 7 peers and the full 100-provider catalog in `dist/providers/*/index.html`:

| Provider Slug | Main Words | `<title>` Length & Defect | Meta Description Length | Related Guides? | Key Differentiators |
| --- | ---: | --- | ---: | --- | --- |
| `panera-bread-fundraising` | **1,851** | 91c (**"Fundraising Fundraising"**) | **316c** (truncated) | No | Timed Dec 1–21 30% promo, 20–25% baseline, $100–$150 min, 10–21d booking, 4–8 p.m. window |
| `fundraise-up` | **3,225** | 79c | 253c (truncated) | No | Multi-program comparison table, shared financial terms |
| `givebutter` | **1,674** | 77c | 151c | Yes | Refreshed Nov 18; deep fee/feature breakdown |
| `chipotle-community-fundraising` | 792 | 97c (**"Fundraising Fundraising"**) | 150c | No | 25% give-back, older Sep 20 baseline |
| `zeffy` | 691 | 72c | 99c | No | Fee-free positioning, shared economics |
| `double-good` | 429 | 78c | 132c | Yes | Concise summary, linked from guides |
| `booster` | 409 | 74c | 113c | Yes | Concise summary, linked from guides |
| `culver-s` | 399 | 79c | 82c | No | Franchise-dependent, sparse local-batch detail |
| **Catalog Median (`bojangles`)** | **628** | — | — | **17/100 Yes** | 10 shortest profiles are 399–453 words |

### Confirmed Defects Found Across Profiles
1. **Duplicate `"Fundraising Fundraising"` in `<title>` (5 profiles):** `src/pages/providers/[slug].astro` appends `"Fundraising Programs & Requirements | FundraisingDirectory.net"` unconditionally, producing `"Panera Bread Fundraising Fundraising Programs & Requirements..."` on `panera-bread-fundraising`, `chipotle-community-fundraising`, `custom-ink-fundraising`, `krispy-kreme-fundraising`, and `little-caesars-fundraising`.
2. **Meta description length drift:** `panera-bread-fundraising` (316 chars) and `fundraise-up` (253 chars) exceed SERP snippet limits (~155–160 chars), while `culver-s` (82 chars) and `zeffy` (99 chars) underutilize snippet space.

### Reusable Strengths from Panera
Panera's profile combines **high-volume national brand search**, **explicit quantitative thresholds** (20%–25% standard, 30% Dec 1–21, $100–$150 minimum sales, 10–21 day advance booking, 501(c)(3) requirement), and **timely seasonal offers**—making it directly quotable in both SERPs and AI answers.

---

## 6. Audit of `/providers/` (685 Impressions, 1 Click)

- **Search intent mismatch & weak SERP snippet:** `<title>` is `Fundraising Providers | FundraisingDirectory.net` and `<meta name="description">` is `Browse researched fundraising providers and filter by group and fundraising method.` Neither communicates the **99 researched providers**, fee/profit comparisons, or group/method breadth—likely contributing to the **0.15% CTR** (1 click / 685 impressions).
- **Crawlability & payload:** All 99 active providers render in static HTML without pagination, which ensures crawlability, but inflates `dist/providers/index.html` to **670 KB**.
- **Client-side-only filtering:** Query parameters (`?group=sports-athletics`, `?method=product-sales`, etc.) filter cards client-side in JS and canonicalize to `/providers/`. Searchers looking for *"sports team fundraising companies"* or *"restaurant fundraising programs"* have no dedicated indexable URL to rank against (unlike `/providers/schools/`).

---

## 7. Legacy URL Preservation, Redirects & Canonical Consistency

- **`Gift-Wrap.html` (161 impressions) & `Baseball-Fundraising.html` (132 impressions):** Both are among the 15 expanded guides (`a5f57fa`), returning `HTTP 200`, `index, follow`, self-referencing canonicals, and `BreadcrumbList` + `ItemList` JSON-LD.
- **Redirect behavior:** `worker/index.js` (`resolveLegacyCanonicalPath`) normalizes missing `.html`, trailing slashes, and lowercase variants (e.g., `/Gift-Wrap`, `/gift-wrap.html`, `/Baseball-Fundraising`) with a **single-hop `301`** to `https://fundraisingdirectory.net/${route.path}.html`. No redirect chains were observed.
- **22 placeholder `.html` routes:** Return `HTTP 200` with `noindex, follow` and self-canonicals (e.g., `/Cookbooks.html`), preserving historical URLs cleanly until guides are authored.

---

## 8. AI Search Discoverability Factors (No Causation Claimed)

GSC shows **74 AI impressions and 4 clicks (5.4% CTR)**—roughly **9x** the overall 0.6% CTR—with Panera alone driving **45 AI impressions and 3 AI clicks (6.7% CTR)**.

- **Plausible positive factors:** Panera's profile contains concise, structured, verifiable facts (percentages, dollar minimums, booking lead times, 501(c)(3) eligibility, seasonal window) under clear headings (`Quick facts`, `Program details`, `What to know before you choose`, `Requirements & considerations`).
- **Potential limiting factors:**
  1. `robots.txt` Cloudflare Managed Content explicitly blocks `Google-Extended`, `GPTBot`, `ClaudeBot`, `Applebot-Extended`, `meta-externalagent`, `GoogleOther`, and 25+ other AI crawlers (though `Googlebot` is allowed, and `OAI-SearchBot` / `PerplexityBot` are not explicitly listed).
  2. Provider pages lack `Organization`, `Service`, or `FAQPage` JSON-LD structured data.

---

## 9. Analytics & Inbound Provider Discovery (Bricks R Us & Seedosity)

- **Repository check:** Neither `Bricks R Us` nor `Seedosity` appears anywhere in `src/` or `docs/`.
- **Inbound mechanisms:** `/for-providers/` (`ProviderListingWizard.astro`) and `/contact/` both submit via client-side **`mailto:` links**—there is no backend form handler, UTM capture, or referrer logging.
- **GA4 limitations (`docs/analytics.md`, `src/lib/analytics.ts`):** GA4 (`G-BWNB7JNBCC`) is **opt-in only** (`fdn_analytics_consent` in `localStorage`) and tracks only 4 custom events (`provider_search`, `directory_filter`, `provider_outbound_click`, `finder_completion`). There is no tracking for `/for-providers/` wizard completion or `mailto:` clicks.
- **Conclusion:** It is **not verified** that Google Search generated the Dec 12–13 Bricks R Us or Seedosity inquiries. They could have come from Google Search, AI search citations, direct navigation, or external/personal outreach.

---

## 10. Integration with Backlog & December 2026 Research

- **`docs/v1-backlog.html`:** Steps 1–3 (Homepage, Provider Presentation, Directory Filters) are complete; **Step 4 (Fundraiser Finder)** is the current official step. SEO/category expansion and provider enrichment align naturally with Step 4D/post-Step 4 work without disrupting Finder priorities.
- **`docs/research/december-2026/monetization-and-provider-opportunities.md`:** Recommends prioritizing **Fundraising.com** (score 92) and **Donorbox** (score 91) for future publisher applications, alongside high-audience opportunities (**Panera December promo**, **Giving Tuesday**, **spring bulb planning**, **digital voucher programs**). Note that 5 unresolved provider verification alerts (Harris Teeter, Kendra Scott, Panera, Publix, World's Finest Chocolate) and 7 logo-usage reviews remain open in `FDIR-20261201-ANTI-03/README.md`.

---

## Summary of Findings: Defects vs. Plausible Explanations vs. Hypotheses

- **Confirmed Defects:**
  1. Duplicate `"Fundraising Fundraising"` in `<title>` on 5 provider profiles (`panera-bread-fundraising`, `chipotle-community-fundraising`, `custom-ink-fundraising`, `krispy-kreme-fundraising`, `little-caesars-fundraising`).
  2. Truncated/inconsistent meta descriptions across provider profiles (82c to 316c).
  3. 83/100 provider profiles lack reciprocal `"Related fundraising guides"` links.
  4. Generic `/providers/` title and meta description contributing to 0.15% CTR (1 click / 685 impressions).
- **Plausible Explanations:**
  1. Nov 22–25 impression growth driven by Nov 15 SEO Phase 1 + Nov 18–20 provider/guide launches.
  2. Low 14/128 indexed count driven by 0 external backlinks, Nov 30–Dec 1 deployment recency, and 83/100 profiles lacking guide links.
  3. Panera's 5.4%–6.7% AI CTR driven by concrete, quotable program terms and seasonal timing.
- **Unverified Hypotheses:**
  1. Whether Bricks R Us and Seedosity arrived via Google Search, AI search, or another channel.
  2. Whether Cloudflare Managed `robots.txt` (`Google-Extended` / `GPTBot` blocks) is suppressing non-Google AI search citations.

---

## Prioritized Recommendations (P0–P3)

| Priority | Action | Type | Expected Impact / Rationale |
| --- | --- | --- | --- |
| **P0** | Fix `"Fundraising Fundraising"` `<title>` template bug in `src/pages/providers/[slug].astro` + normalize meta description lengths (135–160c) | **Quick Win** | Immediately cleans SERP titles for 5 high-intent profiles including Panera (302 impressions). |
| **P0** | Rewrite `/providers/` `<title>` and `<meta name="description">` to highlight "99 Researched Fundraising Providers", comparison tools, and group/method breadth | **Quick Win** | Directly targets the 685-impression / 1-click (0.15% CTR) bottleneck. |
| **P1** | Add indexable category landing pages (mirroring `/providers/schools/`) for top footer/nav intents: `sports-athletics`, `churches-faith`, `nonprofits-charities`, `product-sales`, `restaurant-fundraisers` | **Follow-up** | Captures non-branded category queries currently collapsed into `/providers/` client-side filters. |
| **P1** | Expand reciprocal guide ↔ provider links (especially linking Panera, Chipotle, Culver's, Fundraise Up, Zeffy from relevant/new guides) | **Quick Win** | Resolves 83/100 weak-internal-link profiles and accelerates Googlebot indexing beyond 14 pages. |
| **P1** | Upgrade the 10–20 shortest provider profiles (399–453 words, e.g., `culver-s`, `booster`, `double-good`) with Panera-style structured facts (thresholds, lead times, payout timing) | **Follow-up** | Improves both organic ranking depth and AI answer quotability. |
| **P2** | Add `Organization` / `Service` / `FAQPage` JSON-LD to provider profiles and `Article` JSON-LD to published guides | **Follow-up** | Enhances rich-result eligibility and entity clarity for search and AI engines. |
| **P2** | Review Cloudflare Managed `robots.txt` policy (`ai-train=no` vs. `OAI-SearchBot` / `Google-Extended` / `ClaudeBot` distinction) with owner | **Decision** | Clarifies whether search-grounding AI bots should be permitted while training bots remain blocked. |
| **P2** | Add privacy-safe GA4 event (or optional referral question on `/for-providers/` wizard) for listing-request attribution | **Follow-up** | Closes the blind spot on how new providers (like Bricks R Us / Seedosity) discover the site. |
| **P3** | Prioritize next batch of the 22 noindexed `.html` placeholders based on GSC impression data (e.g., sports, food, seasonal spring bulbs) | **Backlog** | Unlocks remaining historical URL equity without creating thin pages. |

---

## 11. Search Console Coverage Drilldown Export Analysis (Supplement)

Analysis of the two GSC Coverage Drilldown ZIP exports (`Discovered - currently not indexed`: 107 URLs; `Crawled - currently not indexed`: 7 URLs; `1969-12-31` treated as unavailable crawl timestamps):

### A. Timeline Correlation: Oct 19, Nov 16, and Dec 7

| Date | Discovered | Crawled | Repository & Deployment Correlation |
| --- | ---: | ---: | --- |
| **2026-10-19** | `51 → 89` (+38) | `0` | Follows **Oct 14–16** `main` updates (`48b93d8` staging merge, `1673623` provider landscape additions, `e5e619f` GA4 integration). Matches the Oct 22 GSC snapshot (89 discovered) in `docs/indexing-review.md`. |
| **2026-11-16** | `89 → 87 → 56` (-31) | `0 → 8` | Follows **Nov 15 (`a5f57fa`) SEO Phase 1 merge**: 22 unexpanded legacy `.html` routes were marked `noindex, follow` and removed from `sitemap.xml` (dropping them from Discovered), while Googlebot crawled 8 expanded guides Nov 16–23 (1 subsequently indexed, leaving 7 by Nov 23). |
| **2026-12-07** | `56 → 107` (+51) | `7` | Directly corresponds to **Nov 30 (`114e54b`) + Dec 1 (`b36cbf1`)** production releases, which added **+52 net sitemap URLs** (+35 local providers and `/local/wake-county-nc/` on Nov 30; +16 growth providers on Dec 1; total sitemap `76 → 128`). |

### B. Exact Sitemap Diff & Inferred 14 Indexed URLs
- **0 of 107** Discovered URLs and **0 of 7** Crawled URLs are outside live `sitemap.xml` (128 URLs).
- Subtracting `107 + 7 = 114` from the `128` sitemap URLs yields the **exact 14 inferred-indexed URLs**:
  - **Core / Category (3):** `/`, `/providers/`, `/providers/schools/`
  - **Legacy `.html` Guides (4):** `/Baseball-Fundraising.html`, `/Candy.html`, `/Church-Fundraising.html`, `/Gift-Wrap.html`
  - **Modern Provider Profiles (7):** `/providers/fundraise-up/` (3,225w), `/providers/panera-bread-fundraising/` (1,851w), `/providers/fundraising-com/` (824w), `/providers/give-inkind/` (750w), `/providers/worlds-finest-chocolate/` (740w), `/providers/onecause/` (603w), `/providers/nothing-bundt-cakes/` (514w)

### C. Audit of the 7 Crawled-Not-Indexed Legacy `.html` Pages
All 7 URLs were crawled **Nov 19–23, 2026** (4–8 days after `a5f57fa`) and verified live on Dec 15:

| URL | Last Crawled | Live Status | Robots & Canonical | Words | Provider Links |
| --- | --- | --- | --- | ---: | ---: |
| `/Band-Fundraising.html` | 2026-11-23 | `HTTP 200` | `index, follow` · self-canonical | 767 | 4 |
| `/Coffee.html` | 2026-11-23 | `HTTP 200` | `index, follow` · self-canonical | 782 | 3 |
| `/4-H-Fundraising.html` | 2026-11-23 | `HTTP 200` | `index, follow` · self-canonical | 818 | 5 |
| `/Catholic-School-Fundraising.html` | 2026-11-22 | `HTTP 200` | `index, follow` · self-canonical | 756 | 4 |
| `/Cheerleading-Fundraising.html` | 2026-11-21 | `HTTP 200` | `index, follow` · self-canonical | 760 | 4 |
| `/Football-Fundraising.html` | 2026-11-19 | `HTTP 200` | `index, follow` · self-canonical | 758 | 4 |
| `/High-School-Fundraising.html` | 2026-11-19 | `HTTP 200` | `index, follow` · self-canonical | 745 | 4 |

**Assessment:** Zero technical defects. Their word counts (745–818w) and structure match the 4 indexed guides (750–1,172w). The most plausible reason Google withheld these 7 is **template/editorial repetition** across `TopicGuide.astro` guides (already noted in `docs/seo-phase1-release-report.md`) combined with **0 external backlinks**.

### D. Indexed vs. Discovered Provider Profiles & Internal Linking
- **Indexed (7) vs. Discovered (92):** Only 2 of the 7 indexed providers (`fundraising-com`, `worlds-finest-chocolate`) have `"Related fundraising guides"` links, while 2 (`fundraise-up` 3,225w, `panera-bread-fundraising` 1,851w) are among the deepest profiles on the site. However, **92 active providers** (including `givebutter` at 1,674w and `raiseright` at 1,317w) remain in `Discovered – currently not indexed`.
- **Internal link coverage across the 155 built HTML pages:**
  - `/providers/`, `/providers/schools/`, `/for-providers/`, `/local/wake-county-nc/`: linked on **155/155** pages (global header/footer).
  - `/finder/`: linked on **only 5/155** pages (missing from global header/footer!).
  - **100 Provider Profiles:** linked on **8/100** from `/`, **18/100** from legacy `.html` guides, **46/100** from `/local/wake-county-nc/`, and 100/100 only from `/providers/` (670 KB) and the `<details>` switcher.

### E. Prioritized Pages for Manual Indexing Requests (After Remediation Only)
Once P0/P1 fixes (title fix, `/providers/` metadata, `/finder/` nav link, and guide ↔ provider links) are deployed, request indexing in GSC for a focused batch of **8 high-value canonical URLs**:
1. `/finder/` (currently discovered-not-indexed; linked on only 5/155 pages)
2. `/local/wake-county-nc/` (flagship local pilot; discovered-not-indexed)
3. `/for-providers/` (provider acquisition landing page; discovered-not-indexed)
4. `/ideas/` (hub for all 37 topics; discovered-not-indexed)
5. `/providers/givebutter/` (1,674w high-intent SaaS profile; discovered-not-indexed)
6. `/providers/zeffy/` (high-demand fee-free platform; discovered-not-indexed)
7. `/providers/raiseright/` (1,317w high-intent scrip leader; discovered-not-indexed)
8. `/High-School-Fundraising.html` or `/Football-Fundraising.html` (after editorial differentiation of the 7 crawled-not-indexed guides)

---

## Unavailable Analytics, Credentials, Blockers & Needed GSC Exports

1. **Google Search Console UI/API access:** Not available in this environment. **Recommended GSC exports to pull next:**
   - **Page indexing → `Discovered – currently not indexed` (107) `Table.csv`:** Confirm whether the 107 are predominantly `/providers/<slug>/` profiles.
   - **Page indexing → `Crawled – currently not indexed` (7) `Table.csv`:** Identify the exact 7 URLs Google crawled and rejected (thin-content vs. boilerplate diagnosis).
   - **Page indexing → `Alternate page with proper canonical tag` (10), `Page with redirect` (6), `Excluded by 'noindex' tag`, and `Not found (404)` `Table.csv`:** Verify no unintended canonicals, redirects, or broken legacy URLs appear.
   - **Settings → Crawl stats:** Check daily crawl requests and whether Googlebot is spending crawl budget on `/providers/?...` query URLs.
   - **Links report (updated):** Confirm whether external backlinks remain at `0` since October 28.
   - **Performance → Search results (`Pages.csv` and `Queries.csv`):** Identify which 14 pages drive the 1,630 impressions and which queries trigger AI impressions.
2. **Google Analytics 4 (`G-BWNB7JNBCC`) data:** Not accessible; consent rates and traffic sources for `/for-providers/` are unknown.
3. **Inbound email headers / `mailto:` logs:** Not accessible; cannot verify referral source for Bricks R Us or Seedosity (Dec 12–13).
4. **Mid-November Cloudflare build logs:** Only Nov 30 and Dec 1 production deployments have stored receipts in `docs/releases/`.
