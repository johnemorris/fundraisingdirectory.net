# Provider branding operations

Brand identity is separate from programs, branches, territories and factual verification. Every provider links through `identity.brand_id` to one business record in `src/data/branding/catalog.json`. Locations still reference provider/program IDs and inherit branding; they never own copied logos. The historical nullable `identity.logo` field remains accepted for compatibility but is no longer rendered. Representative photographs in `visuals.ts` remain illustrative content, not brand marks.

## Reviewed acquisition

1. Find the business's own media/press assets and usage guidelines. An official website header can establish authentic identity but does not itself grant an express license. Missing published guidelines alone are not an explicit prohibition; assess the actual restrictions and intended editorial identification. A third-party logo service is not a primary source. Record the original asset URL, permission/guideline URL, actual review date and restrictions. Do not create accounts, contact businesses or claim permission without authorization.
2. Use authentic, unmodified supplied PNG or self-contained SVG. Preserve color, clearspace and aspect ratio; never fabricate a mark or derive a supposedly official palette from its pixels. Optional colors require their own primary source. No hotlinking or runtime logo service is used.
3. Use `pending` or `restricted` when rights/delivery are unresolved. `editorial-media` (reviewed press supply), `editorial-identification` (reviewed official art used solely to identify the business, with no express license claimed) and `permission-recorded` assets can render. Explicit prohibitions remain `restricted`; missing delivery or unreviewed assets remain `pending`. Neither asserts affiliation or a broad license. Keep any written permission outside public source files if private; publish only the appropriate public basis.
4. Store one physical file per variant under `public/brands/<brand-id>/`. Primary, compact, light and dark keys are supported; an omitted variant falls back to primary or an available light/dark mark. Use the same path for identical variants. Surface metadata selects a neutral light/navy backing. Do not duplicate bytes or use an asset from a different business directory.
5. Enter exact intrinsic dimensions and SHA-256, source provenance, usage status/basis/restrictions. Image files are limited to 250 KB. Safe SVG rejects scripts, handlers, remote dependencies and embedded images. PNG dimensions/signature are checked. Add a reviewed canonical record and provider reference together when introducing a new business; this is an editorial step, not an automatic logo scrape.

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

84 canonical businesses are linked. Four have reviewed hosted logos: Culver’s (official media supply), Goodberry’s, Smithfield’s and Tidal Wave (unmodified official-site artwork used for editorial identification). Five files total; no colors were inferred. Culver’s no-tagline signature retains its documented minimum dimensions/clearspace at the smaller component size. Editorial identification does not assert affiliation, ownership or express permission.

The separate [unresolved asset backlog](provider-branding-unresolved.json) lists the remaining 80 businesses (79 pending, Chuck E. Cheese restricted). Refresh after asset review/ingestion with `npm run branding:backlog -- --write`; its generation timestamp is administrative, not a factual verification date. Panera, Chipotle and Givebutter retain their specific retrieval/access gaps. Autobell's two current referenced official PNG URLs returned 410 during this review; it needs a fresh official asset location and policy review. This is a retrieval gap, not a declared reuse prohibition.

Business categories reuse the original Wake inventory: food/dining, shopping, activities/venues and local services. Other businesses default to the general fundraising icon until categorized. The category field lives once in the canonical brand record and is shared by icons and local filter labels; it does not change program eligibility or local participation. Preserve all geographic/program source dates during branding work.
