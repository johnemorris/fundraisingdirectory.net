# FDIR-20261201-ANTI-03 — December Growth Production Release

Owner approval: December 1, 2026. Approved staging runtime `bd5ef29a1b8f23e1a35ce8f7963437449e6c34b0` on `codex/december-growth-release`; previous production `4798765e667e79284cb183b29ffd64c051575d0e`.

## Promotion preflight

The release checkout is clean apart from this release receipt and the read-only branding QA extension. Origin main remains at the stated previous production commit; there are no intervening main commits. The two commits after the approved runtime contain validation documentation only. Source, data and asset paths match the approved runtime.

Approved staging was reverified at `bd5ef29a`: 100 provider profiles, 100 authentic logos / 101 exact hosted asset hashes, 111 geographic records and 128 sitemap URLs match the release build. Canonical inventory contains 100 providers and 135 programs; the local-search payload is a separately filtered program subset. Five research counties and 20 sourced city shortcuts remain unchanged.

All 182 automated tests and the SEO approval gate passed. A production build using the existing public production analytics configuration passed, including metadata, sitemap, canonical/link, local-data and branding validation. Worker packaging dry run passed. Local Worker routing and city-control regressions are recorded in the final verification receipt after completion.

Safe append ingestion retries report zero additions and 56 exact skips. Existing provider/program identities, 55 baseline geographic records, branding and affiliations are preserved. All commercial-research approved destinations remain null. Timestamp-based expiration, location-specific participation and financial terms, and shared branded city/business controls retain the staging implementation.

## Deployment and rollback

Promote through the existing non-fast-forward main merge and Cloudflare Workers Builds integration. Do not change DNS, routes, build variables, dependencies or production configuration. Verify the exact serving merge SHA, footer, public discovery flows, hosted logos, SEO routes, seasonal cutoffs and consent after deployment.

Pre-release active deployment: `a2c66914-e6e8-48a5-b55e-33ae9c427847`, version `68b9a016-81f5-4a60-b73a-de755de00a46`, 100% traffic. This is the rollback target if a material regression appears. No external data migration or resource change is involved.

## Preserved research and limitations

The [67-opportunity ledger](../december-2026/opportunity-ledger.json) retains 56 imports and 11 deferred opportunities. All 20 potential new identities were evaluated: 16 created and four held. [Provider correction dispositions](../december-2026/provider-corrections.json), the [monetization research](../../research/december-2026/monetization-and-provider-opportunities.md), and the [logo acquisition ledger](../../provider-logo-acquisition.json) remain authoritative historical evidence. Do not advance source verification dates during deployment or infer storefront participation, geographic boundaries, permission or affiliation.

Preserve the qualified Noodles resolution, partial Little Caesars correction and unresolved Harris Teeter, Kendra Scott, Panera, Publix and World’s Finest Chocolate findings. Preserve documented logo usage conditions, including Shake Shack; acquiring an authentic mark does not establish permission. Affiliate opportunities remain inactive pending approval. Coverage is incomplete, ZIP distances are approximate and some operators/storefronts lack verified boundaries or coordinates.

Final deployment identity, live verification results, screenshots and backlog reconciliation will be recorded after production acceptance. No production success is asserted by this preflight receipt.
