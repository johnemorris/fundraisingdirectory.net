# FDIR-20261201-ANTI-02 — branded dropdown controls

December 1, 2026. Continues staging runtime `f8f44a92` on `codex/december-growth-release`, including its documentation/QA closeout `47c1099`. Staging only; no main merge or production deployment.

Staging runtime: `bd5ef29a` (full commit `bd5ef29a1b8f23e1a35ce8f7963437449e6c34b0`). Worker version: `eac3617b-25fd-4a60-bafc-d4dda6a60ebb`.

Review: [homepage city search](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/#local-entry-title) · [local discovery, Cary / 25 miles](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev/providers/local/?zip=27513&radius=25).

## Implementation

The existing business location selector supplied the keyboard, deferred-selection and dismissal behavior. Its controller is now shared in `src/lib/selectionControl.ts`; `locationSelector.ts` remains a small compatibility adapter for the existing local-card hooks. City enhancement uses the same controller and shared SCSS mixin in `src/styles/_selection-control.scss`. Astro consumers scope the styles to the pilot city component and local results; no global style sheet, dependency or framework was added.

Both homepage and discovery city selectors now provide:

- Opaque white panels, navy county bands, aligned city and tabular-ZIP columns, teal borders/focus, selected and hover states, and consistent typography.
- A city/ZIP search field, filtered county groups, an announced result count and an explicit no-match state. Filtering never commits a ZIP. “Use entered ZIP” clears the optional city choice while retaining the manual ZIP.
- An approximately 18rem maximum panel, an internally scrolling option list, viewport padding, placement above/below the trigger and visual-viewport resize handling. Platform top-layer popovers escape ancestor overflow/transform/stacking contexts; a fixed-position fallback supports platforms without the Popover API.
- Keyboard opening, filtering/type-ahead, arrow navigation, explicit Enter selection, Escape cancellation, outside-click dismissal, and normal Tab/Shift+Tab progression. The city opener exposes an expandable nonmodal dialog containing an editable combobox/listbox; county groups have labels and options expose selection state. The business selector retains its select-only combobox semantics and familiar public hooks.

The hidden native city backing control retains existing change handling, but is absent from the enhanced tab order and accessibility tree. ZIP remains authoritative; radius, Raleigh 27610 / 50-mile defaults, URL parameters, browser history, result handoff and source mappings are unchanged. With JavaScript disabled, the existing manual ZIP/radius forms, national links and sourced guide fallback remain functional. No new city pages or runtime geographic service is introduced.

## Review of other dropdowns

Business-location lists now reuse the shared implementation. Radius choices and per-business program-format selects are short, bounded lists and retain native behavior. Finder/discovery facets already use their established disclosure/checkbox controls. Owner-only intake taxonomy and multiselect editors are a different authoring workflow and remain untouched. This avoids widening a focused presentation change into unrelated form refactoring.

## Validation

[validation-results.json](validation-results.json) records final test/build/deployment results. [inventory-validation.json](inventory-validation.json) checks preserved provider, location, city, geographic matching, branding and dependency paths against `f8f44a92`: 100 providers, 135 programs, 111 geographic records, 20 city mappings, 100 logos and 101 registered assets remain unchanged.

All 182 automated tests passed. Preview and production-mode builds passed. Six browser suites passed against staging: shared controls (15 checks), city behavior (15 observations), business visual regressions (14 checks), local discovery (38 viewport checks), branding (18 checks), and broad regression/seasonal checks (25 observations). Deployed verification matched all 101 hosted asset hashes, 100 provider profiles, 111 geographic records and 128 sitemap URLs. Route checks passed all 39 legacy routes and 78 direct redirect variants. Initial checks reached staging during deployment propagation; the final suites passed after confirming the new runtime.

Automated tests cover city/ZIP matching and search normalization. Browser regressions exercise grouped filtering, empty results, keyboard/focus/selection, no premature ZIP commit, outside dismissal, internal scrolling, top-layer painting through clipped ancestors, a short mobile viewport, 320/390/820/1280/1440px layouts, fixed-position platform fallback, all 20 mappings on both pages, manual nationwide ZIPs, unchanged radius/defaults, history/reload, no-JavaScript behavior, and business-location participation/financial safeguards. Existing branding and broader Finder/search/comparison/SEO/consent regressions are retained.

An explicit negative tab index prevents Chrome’s scroll-container auto-focus behavior from adding an unwanted tab stop inside the listbox. Active options remain managed through `aria-activedescendant`. Position calculations reserve viewport gutters at both ends and clamp final placement after layout. Native editable-input text editing and IME composition are preserved.

Production-mode validation uses the repository’s test-only GA Measurement ID; staging is rebuilt as preview with analytics inactive. Staging keeps its noindex headers and empty production route list.

## Screenshots and review

Final desktop/mobile screenshots from staging are stored in [screenshots/](screenshots/). Captures include both homepage and discovery menus and city/ZIP-filtered states. [Desktop discovery](screenshots/desktop-local.png), [mobile discovery](screenshots/mobile-local.png), [desktop homepage](screenshots/desktop-home.png), [mobile homepage](screenshots/mobile-home.png), and [unfiltered desktop discovery](screenshots/desktop-local-all.png).

## Reconciliation

All requested presentation, grouping/filtering, shared-control reuse, keyboard/screen-reader semantics, clipping/mobile, fallback, SCSS/rem, behavior-preservation, regression, commit, screenshot and staging items are implemented. No feature item is deferred. No new implementation blocker is known. Main merge and production promotion remain owner decisions.
