# Local Fundraising Discovery — Architecture & Implementation Recommendation

**Date:** 2026-11-26  
**Target Stack:** Astro 5 static generation + Cloudflare Workers (`fundraisingdirectory.net`)  
**Design Principle:** Extend existing canonical schemas and static/edge infrastructure cleanly (`docs/ARCHITECTURE.md`), avoiding database bloat, duplicated provider records, or thin programmatic SEO pages.

---

## 1. Review of Existing Provider Data Model

The current v2 schema ([src/data/providerSchema.ts](../../../src/data/providerSchema.ts)) already models several concepts needed for local discovery:

- `geography.scope`: `["us-nationwide", "us-regional", "us-state-specific", "local", "canada", "international"]` ([src/data/taxonomies/geography.ts](../../../src/data/taxonomies/geography.ts))
- `geography.countries`, `geography.states`, `geography.regions`, `geography.notes`
- `programs[].geographic_restriction`: `{ countries, location_participation_required, notes }`
- `programs[].economics.arrangements[].effective_window`: `{ start_date, end_date }` (powers runtime dated-offer transitions in `src/lib/dateWindow.ts`)

### Current Gaps for ZIP / Radius Local Discovery

1. **No machine-readable coordinates, ZIPs, or service territories:** `geography.regions` and `geography.notes` are free-text strings. You cannot answer *"What is within 10 miles of 27609?"*
2. **No per-location override entity:** As Wake County research proved (`Sky Zone Raleigh` vs `Sky Zone Apex`; `Chick-fil-A` operators; `Kona Ice` territories), **program terms live at the brand/program level, while participation status, store address, coordinates, and local overrides live at the location/territory level**.
3. **No structured lead-time / day-of-week / negative-confirmation flags:** Organizers searching locally care about *"Can I book within 14 days?"*, *"Does it run Mon–Wed?"*, and *"Does Biscuitville do cash spirit nights?"* (`no`).

---

## 2. Proposed Modular Data Model Extension (Zero Provider Duplication)

**Core Rule:** Keep **one canonical `Provider` YAML** per brand/business in `src/content/providers/<slug>.yaml`. Store physical storefronts and franchise territories in a **separate normalized collection/dataset** (`src/content/locations/<provider-slug>.json` or `.yaml`, or a dedicated `locations` collection in `src/content.config.ts`) that references `provider_slug` and `program_id`.

### A. Canonical Provider Extension (`providerSchema.ts`)

Add an optional `local_discovery` block on `providerSchema` / `providerProgramSchema`:

```ts
// Additive, backward-compatible extension (optional on existing 49 providers)
participation_model: z.enum([
  "corporate-standardized",      // e.g., Chipotle, Panda Express, Chuck E. Cheese
  "franchise-location-verified", // e.g., Panera, Smithfield's, Sky Zone, Chick-fil-A
  "territory-service-area",      // e.g., Kona Ice (ZIP-matched mobile trucks)
  "regional-store-network",      // e.g., Harris Teeter, Publix, Lowes Foods, Autobell
  "in-kind-or-corporate-only",   // e.g., Biscuitville (negative confirmation for cash)
  "unverified-local-candidate",  // e.g., Two Roosters, Milton's (never auto-featured)
]).optional(),

scheduling_windows: z.object({
  days_of_week: z.array(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"])).optional(),
  time_blocks: z.array(z.string()).optional(), // e.g. ["11:00-14:00", "17:00-20:00"]
  frequency_limit: z.string().optional(),     // e.g. "1 event per 30 days"
}).optional(),
```

### B. Normalized Location / Territory Collection (`locations`)

Each brand has **at most one** location index file (`src/content/locations/<provider-slug>.json`) containing lightweight location/territory records:

```json
{
  "provider_slug": "smithfields-chicken-n-bar-b-q",
  "locations": [
    {
      "id": "loc_scnbnc_wake_forest",
      "program_id": "prog_000080",
      "name": "Smithfield's Chicken 'N Bar-B-Q — Wake Forest",
      "geography_type": "storefront",
      "address": "12504 Capital Blvd",
      "city": "Wake Forest",
      "state": "NC",
      "zip": "27587",
      "county": "Wake",
      "lat": 35.9628,
      "lng": -78.5269,
      "participation_status": "confirmed",
      "local_terms_override": null,
      "booking_url": "https://www.scnbnc.com/",
      "contact_phone": "+1-919-488-8388",
      "verified_at": "2026-11-26"
    },
    {
      "id": "loc_kona_western_wake",
      "program_id": "prog_000095",
      "name": "Kona Ice of Western Wake",
      "geography_type": "territory",
      "zip_prefixes_or_zips": ["27502", "27511", "27513", "27518", "27519", "27523", "27539", "27540", "27560"],
      "county": "Wake",
      "state": "NC",
      "centroid_lat": 35.7915,
      "centroid_lng": -78.7811,
      "participation_status": "confirmed",
      "contact_email": "passaro@kona-ice.com",
      "verified_at": "2026-11-26"
    }
  ]
}
```

**Why this solves all three scopes without duplication:**
1. **National / Virtual Programs** (e.g., Givebutter, Panda Express Virtual, Harris Teeter corporate rules): Matched directly via `geography.scope` (`us-nationwide` or `states: ["NC"]`) without needing 10,000 storefront rows.
2. **Regional / Multi-Store Programs** (e.g., Smithfield's, Autobell, Lowes Foods): One `Provider` YAML holds all economics, W-9 rules, and sources; `locations/<slug>.json` holds the verified local stores (`lat/lng/zip`) and optional `local_terms_override` (e.g., Panera's 20% vs 25% per cafe, or Sky Zone Raleigh 20% vs Apex custom).
3. **Hyper-Local Independents** (e.g., American Pride Xpress Carwash, Milton's Pizza): One `Provider` YAML with `geography.scope: ["local"]` + 1–4 location rows.

---

## 3. ZIP Code & Radius Discovery Architecture

### Geographic Data Sources
1. **US Census Bureau ZCTA Gazetteer / SimpleMaps US Zips (Free / CC-BY or Public Domain):**
   - ~33,700 Census ZCTAs (or ~41,000 USPS ZIPs including PO Boxes) mapped to `{ zip, lat, lng, city, state, county }`.
   - Public-domain Census ZCTA Gazetteer files cost **$0** and have no per-lookup API fees or rate limits.
2. **Store Coordinates:**
   - Verified directly from brand store locators during provider intake/refresh (exact store `lat`/`lng`), avoiding runtime geocoding API calls.

### Query Execution: Static Index vs. Cloudflare Worker Edge Endpoint

| Option | Payload / Cost | Latency | Recommendation |
| :--- | :--- | :--- | :--- |
| **A. Client-side static JSON** | Full US ZIP table (~41k rows) is ~1.1 MB raw / ~380 KB gzipped. Too heavy for initial page load, fine if lazy-loaded only on `/local/` or `/finder/`. | ~100ms after lazy fetch | Good only for pilot (Wake County ~60 ZIPs = 3 KB). |
| **B. Cloudflare Worker Edge Route (`/api/local-search?zip=27609&radius=15`)** | Store compact US ZIP centroid lookup + compiled location index as static Worker assets or chunked by 3-digit ZIP prefix (`zips/276.json` = ~2 KB each!). | **<15 ms at edge**, **0 KB** unused client JS | **Recommended for nationwide scale.** |

**Hybrid Sweet Spot (Best of Both Worlds):**
- Partition the US ZIP centroid table by **3-digit ZIP prefix** (`005`–`999`, ~900 tiny JSON files of 1–4 KB each, served from Cloudflare static assets at `$0` compute cost), or serve via a lightweight Worker route `/api/local?zip=27609&radius=15`.
- Compute distance using the **Haversine formula** against:
  1. `storefront` locations within `radius` miles (`lat`, `lng`),
  2. `territory` records whose `zips` / `county` match the queried ZIP, and
  3. `state` / `us-nationwide` regional programs (grouped clearly in a separate *"Available Statewide / Online"* section so local brick-and-mortar results aren't drowned out by national crowdfunding platforms).

---

## 4. Operating Costs, Maintenance & Automated Re-Verification

### Operating Costs
- **Hosting & Edge Compute:** **$0/month** on Cloudflare Workers Paid/Free static assets + Worker requests (no external SQL database, no Google Maps Geocoding API per-query billing, no Algolia/Mapbox runtime fees).
- **Optional Paid Tooling (Only if scaling beyond 1,000+ independent local businesses):** Cloudflare D1 (free tier: 5M reads/day) if dynamic location submissions or high-volume store counts outgrow static JSON bundles.

### Data Maintenance & Automated Source Re-Verification
1. **Tiered Review Cadence (Extending Existing `status.next_review_at`):**
   - **National/Regional Portals (e.g., Chipotle, Panera, Smithfield's):** Scheduled GitHub Action / Worker cron monthly or quarterly checks HTTP status + content hash / key selectors of `official_source_url` and `application_url`.
   - **Storefront Closures / Openings:** Quarterly diff against brand store-locator sitemaps or JSON endpoints (e.g., `fundraising.panerabread.com/locations`) to flag closed locations (`participation_status: "closed"`) automatically.
   - **Dated Promotions (`effective_window`):** Already handled **at runtime without redeployment** via `src/lib/dateWindow.ts`.
2. **Human-in-the-Loop Guardrails:**
   - Automated checks **never auto-publish** unverified rate changes; they flag `verification.review_status: "needs-recheck"` and open an editorial PR/issue.
   - Local businesses can submit/update their own listing via the existing `/for-providers/` wizard (extended with optional location/ZIP fields in Phase 2).

---

## 5. SEO Strategy (Preventing Thin Geographic Pages)

Generating 30,000 `/fundraising-in-<zip>/` or `/fundraising-in-<city>-<state>/` pages would create massive thin/duplicate content risk and violate Google's Helpful Content / Scaled Content Abuse policies.

### Recommended SEO Architecture
1. **Interactive ZIP / Radius Search (`/providers/local/` or `/finder/?zip=...`) is `noindex, follow`:**
   - Query-parameter states (`?zip=27609&radius=10`) keep the canonical URL pointed at `/providers/local/` and carry `noindex, follow`, matching the existing pattern in `ProviderDirectory.astro`.
2. **Quality-Gated Metro / County Hub Pages Only:**
   - Publish indexable, editorial-grade local hub pages **only** when a market clears strict quality thresholds (e.g., **>= 15 confirmed local/regional programs**, local school/PTA context, lead-time comparison table, and verified local examples):
     - Example: `/local/wake-county-nc/` (Pilot anchor page covering Raleigh, Cary, Apex, Wake Forest, Holly Springs, Garner, Fuquay-Varina, Knightdale, Morrisville, Wendell, Zebulon).
   - Add `/local/wake-county-nc/` to `sitemap.xml` only after it passes `validate-topic-seo.mjs`-style depth checks.
3. **Structured Data:**
   - Emit `BreadcrumbList` + `ItemList` on `/local/wake-county-nc/` (consistent with `src/data/structuredData.ts`), and avoid fabricated `AggregateRating` or unverified local schema claims.

---

## 6. Phased Implementation Roadmap

### Phase 1: Wake County Pilot & Schema Foundation (2–3 Weeks, Zero Paid Infrastructure)
- **Data:** Add top **12–15 confirmed Wake County programs** (`Smithfield's Chicken 'N Bar-B-Q`, `Panda Express`, `Goodberry's`, `Autobell Car Wash`, `Tidal Wave Auto Spa`, `Stars and Strikes`, `Sky Zone Raleigh`, `Urban Air`, `Kendra Scott`, `Harris Teeter TIE`, `Publix Partners`, `Lowes Foods Cart to Class`, `Kona Ice`, plus existing `Panera` and `Chipotle`) as canonical providers + `src/content/locations/<slug>.json` for Wake County stores/territories.
- **UI:** Build `/local/wake-county-nc/` hub page + interactive **ZIP + Radius filter** (client-side using a 3 KB Wake/Triangle ZIP centroid JSON for all ~60 Wake County ZIPs).
- **Finder Integration:** Add optional *"ZIP code (optional, for local restaurants & venues)"* filter in Finder / Directory.

### Phase 2: Edge ZIP Lookup & Local Merchant Intake (Weeks 4–6)
- **Edge Search:** Deploy 3-digit-prefix US ZIP centroid assets (`zips/<prefix>.json`) + `/api/local` Worker handler for sub-15ms nationwide ZIP + radius matching.
- **Self-Serve Local Intake:** Extend `/for-providers/` wizard so independent Wake County businesses (`Two Roosters`, `Milton's`, `Gonza`, `Randy's`) and national franchisees can submit verified location terms.
- **Automation:** Add scheduled link-health + store-locator diff script in CI to flag `needs-recheck` records.

### Phase 3: Multi-Metro Expansion (Ongoing)
- Replicate the quality-gated hub model to high-density metros (Charlotte/Mecklenburg NC, Durham/Orange NC, Atlanta GA, Austin TX, etc.) only after each metro reaches >= 15 confirmed local programs.
- Surface statewide/regional grocery & car-wash programs automatically for any ZIP within their state footprint.
