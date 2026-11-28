# Provider branding operations

Brand identity is separate from programs, branches, territories and factual verification. Every provider links through `identity.brand_id` to one business record in `src/data/branding/catalog.json`. Locations still reference provider/program IDs and inherit branding; they never own copied logos. The historical nullable `identity.logo` field remains accepted for compatibility but is no longer rendered. Representative photographs in `visuals.ts` remain illustrative content, not brand marks.

## Reviewed acquisition

1. Find the business's own media/press assets and usage guidelines. A public header image, downloadable logo service or social account is not a reuse permission. Record the original asset URL, permission/guideline URL, actual review date and restrictions. Do not create accounts, contact businesses or claim permission without authorization.
2. Use authentic, unmodified supplied PNG or self-contained SVG. Preserve color, clearspace and aspect ratio; never fabricate a mark or derive a supposedly official palette from its pixels. Optional colors require their own primary source. No hotlinking or runtime logo service is used.
3. Use `pending` or `restricted` when rights/delivery are unresolved. Only `editorial-media` (reviewed press supply for editorial identification) and `permission-recorded` assets can render. Neither asserts affiliation or a broad license. Keep any written permission outside public source files if private; publish only the appropriate public basis.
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

Validation rejects missing/orphan/duplicate brand references, unsupported usage, bad dates, unsafe SVG, checksum/dimension mismatches, duplicate physical assets and unregistered files. `BrandLogo.astro` owns all sizing, surface, aspect ratio, accessibility and neutral fallback treatment. Adjacent company names make logos decorative (`alt=""`); standalone usage supplies a business-specific alt. A shared browser handler replaces failed asset loads with the fallback. CSR Finder/search/comparison/local cards clone server-rendered BrandLogo templates; they do not construct a separate logo system. Templates are limited to discovery pages, not every profile/guide.

## Current coverage and backlog

84 canonical businesses are linked. Culver's has two unaltered official press PNGs (blue signature / white signature), with minimum size and clearspace retained. Its supplied signature guideline PDF was inspected visually. No compact variant is invented by cropping or shrinking below those rules. Colors remain unset because none are needed by this release.

83 businesses have no published asset: 82 pending and Chuck E. Cheese restricted by its stated reuse policy. Specific reviewed gaps are recorded for Panera (press-bank retrieval/private brand portal), Chipotle (registered media kit) and Givebutter (sign-in-gated press-kit document). Other pilot brands require targeted official asset/permission review. The existing illustration registry and all source research remain unchanged. Prioritize the 12 geographically supported brands before acquiring the remaining inventory; logo absence does not block useful, sourced discovery.
