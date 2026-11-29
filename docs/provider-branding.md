# Provider branding operations

Brand identity is separate from programs, branches, territories and factual verification. Every provider links through `identity.brand_id` to one business record in `src/data/branding/catalog.json`. Locations still reference provider/program IDs and inherit branding; they never own copied logos. The historical nullable `identity.logo` field remains accepted for compatibility but is no longer rendered. Representative photographs in `visuals.ts` remain illustrative content, not brand marks.

## Reviewed acquisition

1. Find the business's own media/press assets and usage guidelines. An official website header can establish authentic identity but does not itself grant an express license. Missing published guidelines alone are not an explicit prohibition; assess the actual restrictions and intended editorial identification. A third-party logo service is not a primary source. Record the original asset URL, permission/guideline URL, actual review date and restrictions. Do not create accounts, contact businesses or claim permission without authorization.
2. Prefer authentic SVG, then transparent PNG or lossless WebP. Preserve color, clearspace and aspect ratio; never fabricate a mark or derive a supposedly official palette from its pixels. Optional colors require their own primary source. No hotlinking or runtime logo service is used.
3. Use `pending` or `restricted` when rights/delivery are unresolved. `editorial-media` (reviewed press supply), `editorial-identification` (reviewed official art used solely to identify the business, with no express license claimed) and `permission-recorded` assets can render. Explicit prohibitions remain `restricted`; missing delivery or unreviewed assets remain `pending`. Neither asserts affiliation or a broad license. Keep any written permission outside public source files if private; publish only the appropriate public basis.
4. Store one physical file per variant under `public/brands/<brand-id>/`. Primary, compact, light and dark keys are supported; an omitted variant falls back to primary or an available light/dark mark. Use the same path for identical variants. Surface metadata selects a neutral light/navy backing. Do not duplicate bytes or use an asset from a different business directory.
5. Enter exact intrinsic dimensions and SHA-256, source provenance, usage status/basis/restrictions. Image files are limited to 250 KB. SVG sanitization removes scripts, event handlers and external dependencies, inlines official CSS, and permits only local references or embedded PNG/WebP artwork. Full decode, dimensions, SHA-256 and nonempty alpha are checked for SVG, PNG and WebP. Add a reviewed canonical record and provider reference together when introducing a new business; this is an editorial step, not an automatic logo scrape.

## Ingestion

Create a local candidate JSON with a complete `brand` object (copy the canonical record's shape) and `files`, mapping each new public asset path to its downloaded local file relative to the candidate:

```json
{"brand": "complete reviewed record goes here", "files": {"/brands/brand-example/primary.png": "official-original.png"}}
```

The example is a shape illustration; replace the string with the actual structured record. Obtain a checksum with `shasum -a 256 official-original.png`; record actual dimensions, not a display box size.

```sh
npm run branding:ingest -- /path/reviewed-brand.json
npm run branding:ingest -- /path/reviewed-brand.json --write
npm run branding:validate
npm test
STATUS_LOCATION=preview npm run build
```

Dry run is the default. The command validates the entire proposed catalog and referenced providers before writing, refuses overwrites and preflights destinations. For asset replacement use a new versioned filename and reviewed metadata patch, then remove the now-unreferenced file in the same change. Inspect the diff and run validation again before committing. A filesystem interruption still requires ordinary Git review/recovery; this is not a database transaction. No workflow updates program/source/location factual verification dates.

Validation rejects missing/orphan/duplicate brand references, unsupported usage, bad dates, unsafe SVG, checksum/dimension mismatches, duplicate physical assets and unregistered files. `BrandLogo.astro` owns all sizing, surface, aspect ratio, accessibility and category-icon fallback treatment. Adjacent company names make logos decorative (`alt=""`); standalone usage supplies a business-specific alt. A shared browser handler replaces failed asset loads with the business-category icon; visitors never see missing-logo messages. Category icons are neutral presentation, not fabricated brand marks. CSR Finder/search/comparison/local cards clone server-rendered BrandLogo templates; they do not construct a separate logo system. Templates are limited to discovery pages, not every profile/guide.

## Current coverage and backlog

All 84 canonical businesses were visited and authentic official artwork acquired in the November 29 pass. 77 businesses render hosted logos through every existing BrandLogo consumer; seven acquired marks are held outside public assets for owner review. Six have explicit source restrictions (Bojangles, Charleston Wrap, Chuck E. Cheese, Every.org, Give InKind, Jason’s Deli). Harris Teeter needs an identity-currency check; it is not a reuse prohibition. The complete [acquisition ledger](provider-logo-acquisition.json) records sources, visit attempts, acquisition dates, source-specific conditions, optimization and checksums. The [unresolved backlog](provider-branding-unresolved.json) contains only these seven decisions. Absence of published guidelines is never itself grounds for withholding an authentic official logo.

The noindexed `/branding-review/` route shows all businesses and their publication status. `reports/provider-brand-gallery-2026-11.html` embeds **all 84** acquired marks, including review-only artwork. It is a local owner artifact: never copy this report or `brand-review-assets/` to public assets. Review-only files do not ship in the Worker build. Refresh the artifact with `npm run branding:gallery` and backlog with `npm run branding:backlog -- --write`.

### Repeatable official-site acquisition

1. Prepare an array of `{id,name,website}` using canonical business IDs and official websites. Discover candidates with `PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs BROWSER_EXECUTABLE=/path/to/browser npm run branding:discover -- official-sites.json /private/tmp/logo-candidates`. Use the existing installed browser runtime; this workflow adds no runtime service or dependency. It saves header images, inline SVGs (including computed official presentation colors), CSS candidates, a page screenshot and original source URLs. It never writes the catalog or publishes scraped candidates.
2. Visually review authenticity and identity currency, follow official CDN/media resources when automation is challenged, and reject partner/app/favicon artwork. Save original bytes privately. Original geometry/colors are retained; exact sprite/PDF extractions require documented coordinates/provenance. Do not invent a logo, recolor it, hotlink it, contact businesses or claim affiliation. Missing guidelines/media kits/affirmative permission do not disqualify a publicly displayed official mark. Record actual explicit restrictions for owner review.
3. Prepare a reviewed manifest: `{"acquired_at":"YYYY-MM-DD","brands":[{"id":"brand-example","reviewed":true,"official_page":"https://official.example/","source_url":"https://official.example/logo.svg","original_path":"/private/tmp/logo.svg","status":"acquired","suggested_surface":"light","notes":"Header identity visually reviewed.","attempts":[{"url":"https://official.example/","status":200}]}]}`. For an explicit restriction use `status:"review-needed"` plus `explicit_restrictions:[{url,text}]`. Use `kind:"identity-currency"` for an identity question rather than a legal prohibition. Record source selectors and extraction hashes where relevant. Dates are actual acquisition dates, never program-verification dates.
4. Run `npm run branding:acquire -- reviewed-manifest.json` (dry run), then repeat with `--write`. A complete pass must account for every canonical brand; `--update` permits a reviewed incremental subset for future additions/replacements, merging the ledger. `--partial` is discovery validation only and cannot write. The importer optimizes with existing locked Astro toolchain Sharp/SVGO, validates the entire proposed catalog before any write, and refuses corrupt/empty/animated artwork. SVG is sanitized; raster encoding is lossless with proportional high-quality reduction only when needed. Metadata and original/output hashes record transformations. No automatic policy or identity inference is performed.
5. Run `npm run branding:validate`, `npm run branding:gallery`, backlog refresh, `npm test`, production build and `npm run branding:browser-qa` against the local Worker. Inspect the complete owner contact sheets, staging surfaces and Git diff before committing. Originals are not needed at runtime; retain them in the editorial acquisition workspace if future reprocessing is needed. No factual verification dates are refreshed by this workflow.

Business categories reuse the original Wake inventory: food/dining, shopping, activities/venues and local services. Other businesses default to the general fundraising icon until categorized. The category field lives once in the canonical brand record and is shared by icons and local filter labels; it does not change program eligibility or local participation. Preserve all geographic/program source dates during branding work.
