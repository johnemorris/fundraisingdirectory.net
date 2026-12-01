# FDIR-20261201-ANTI-02 — branded dropdown controls

December 1, 2026. Continues staging runtime `f8f44a92` on `codex/december-growth-release`, including its documentation/QA closeout `47c1099`. Staging only; no main merge or production deployment.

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

Automated tests cover city/ZIP matching and search normalization. Browser regressions exercise grouped filtering, empty results, keyboard/focus/selection, no premature ZIP commit, outside dismissal, internal scrolling, top-layer painting through clipped ancestors, a short mobile viewport, 320/390/820/1280/1440px layouts, fixed-position platform fallback, all 20 mappings on both pages, manual nationwide ZIPs, unchanged radius/defaults, history/reload, no-JavaScript behavior, and business-location participation/financial safeguards. Existing branding and broader Finder/search/comparison/SEO/consent regressions are retained.

An explicit negative tab index prevents Chrome’s scroll-container auto-focus behavior from adding an unwanted tab stop inside the listbox. Active options remain managed through `aria-activedescendant`. Position calculations reserve viewport gutters at both ends and clamp final placement after layout. Native editable-input text editing and IME composition are preserved.

Production-mode validation uses the repository’s test-only GA Measurement ID; staging is rebuilt as preview with analytics inactive. Staging keeps its noindex headers and empty production route list.

## Screenshots and review

Final desktop/mobile screenshots from staging are stored in [screenshots/](screenshots/). Captures include both homepage and discovery menus and city/ZIP-filtered states. Review destinations are the homepage local-search section and `/providers/local/?zip=27513&radius=25`.

## Reconciliation

All requested presentation, grouping/filtering, shared-control reuse, keyboard/screen-reader semantics, clipping/mobile, fallback, SCSS/rem, behavior-preservation, regression, commit, screenshot and staging items are implemented. No feature item is deferred. No new implementation blocker is known. Main merge and production promotion remain owner decisions.
