# December 2026 growth release — staging review

**Deployed and verified:** [December staging](https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev). Runtime source commit `2e6824d4e53149904fe410953e0a54ec0543cc03`; Worker version `81faeb1b-fd02-4c75-b89d-f68a5133a396`. Public staging responses carry `noindex, nofollow, noarchive`; production remains unchanged.

Owner-authorized scope: December growth release, staging only. Production comparison: `4798765e667e79284cb183b29ffd64c051575d0e`; starting checkout: `33963720f8cbbc1bd460e81a5c9386c9a8e46d9a`. Branch: `codex/december-growth-release`. Neither main nor production is modified. Existing December [local research](../../research/december-2026/local-expansion/README.md) and [monetization report](../../research/december-2026/monetization-and-provider-opportunities.md) are retained as research snapshots and reused here. Targeted official logo acquisition and Census address checks supplement those findings.

## Inventory and publication decisions

| Inventory | Production baseline | December staging |
| --- | ---: | ---: |
| Canonical providers / brands | 84 | 100 |
| Distinct programs | 117 | 135 |
| Geographic records | 55 | 111 |
| Storefronts | 52 | 106 |
| Confirmed participation/redemption storefronts | 44 | 63 |
| Confirmed storefronts with sourced coordinates | 43 | 60 |
| Location-dependent storefronts | 8 | 43 |
| Operators without verified service boundaries | 3 | 5 |
| Brands with authentic hosted logos | 84 | 97 |
| Registered logo asset variants | 85 | 98 |

All **67 opportunities** have individual decisions in [opportunity-ledger.json](opportunity-ledger.json): **56 imported and 11 deferred**. Imported locations comprise **19 confirmed storefronts, 35 location-dependent storefronts and two confirmed program operators with unresolved geographic boundaries**. A corporate program plus an official store address qualifies only for the separately labeled dependent section; it does not establish storefront participation. No new exclusive operator boundary is published.

All **20 potential new identities** were evaluated: **16 created, four deferred**. The other **13 businesses reuse existing canonical records**, including when adding another county. New providers are Alpaca Chicken, City Barbeque, Jeni’s, Quickies Car Wash, Hangry Joe’s, Carolina Car Wash, Galaxy Fun Park, Bumble Brews, North Carolina Fun Services, Durham Bulls, Bud’s Tavern, Maple View, Quail Ridge Books, Piada, Shake Shack and Brixx. Maple View and Quail Ridge are explicitly in-kind support; their mailing addresses are not cash fundraising venues. Durham Bulls’ verified concessions program is published without an unsupported storefront address.

The four held identities are Big Air (conflicting operating status), HomeSlice Tavern (historical event only), Page 158 (restricted beneficiary) and LocoPops (no current official merchant terms). Other held leads include a Culver’s address without a verified ZIP, the Bulls’ incomplete address, a historical Smithfield’s address, in-kind mailing records, and unverified location claims. Candidate-level reasons and official evidence remain in the ledger and original normalized research; no uncertain record is promoted to confirmed to meet a count.

Census checks added coordinates to **43 new storefronts**, including 17 confirmed storefronts. Three plausible matches with different street names were rejected. See [geocoding-evidence.json](geocoding-evidence.json). Three confirmed storefronts in the complete catalog lack reliable coordinates; their sourced records remain available without inferred map matches.

| Research market | Published geographic records | Confirmed storefronts | Mapped confirmed |
| --- | ---: | ---: | ---: |
| Wake | 81 | 49 | 47 |
| Durham | 14 | 8 | 8 |
| Orange | 5 | 3 | 3 |
| Johnston | 7 | 2 | 1 |
| Franklin | 4 | 1 | 1 |

Market assignments are research labels rather than municipal-boundary claims. Existing Wake pilot records are preserved, including its nearby-community scope. Durham remains the strongest next expansion market: eight publication-ready confirmed storefronts here versus three Orange, two Johnston and one Franklin. The research’s ninth Durham host lead is the Bulls, held as a geographic record because its address is incomplete. Using the research’s 287.6-square-mile denominator gives **2.78 published confirmed storefronts per 100 square miles**, ahead of Orange 0.75, Johnston 0.25 and Franklin 0.20. These are sample densities, not exhaustive market censuses.

## Ingestion, geography and branding

[local-batch.json](local-batch.json) contains the complete 16-provider / 56-location release batch. The existing location importer now safely appends to existing files, validates references and evidence, rejects duplicate identities/IDs/address aliases, preserves existing records and metadata, and supports exact no-op retries. Default and explicit dry runs write nothing. An approved write locks cooperating imports, stages files, compares original contents before replacement, and attempts rollback after ordinary write errors. It does not claim multi-file crash atomicity; investigate a stale lock before removal. Changed canonical provider records require the existing provider review workflow. Existing reusable provider intake already preserves local metadata and separate program identities; its reviewed-update safeguards remain in place.

```sh
npm run local:intake -- validate docs/releases/december-2026/local-batch.json
npm run local:intake -- publish docs/releases/december-2026/local-batch.json --dry-run
# Owner-authorized editorial writes only:
npm run local:intake -- publish docs/releases/december-2026/local-batch.json --write
node docs/releases/december-2026/validate.mjs
```

The final dry run reports zero provider additions, zero location additions and 56 exact skips. The read-only [inventory reconciliation](inventory-validation.json) verifies every original location is unchanged, all original provider/program identities and brand records remain, and no affiliate destinations were activated. Five-county messaging replaces the Wake-only pilot disclaimer; the existing substantive Wake hub remains scoped to its research market. No thin county or ZIP landing pages are created. Matching still uses the existing hosted ZCTA architecture and no new map service.

Thirteen authentic official logos were acquired through centralized branding, reviewed visually, optimized, hashed and integrated once per business. Three use existing accessible category fallbacks: Bud’s Tavern (catering artwork was the wrong identity), Quail Ridge Books (official retrieval blocked), and Shake Shack (blocked access and explicit IP restriction requiring permission). These reasons remain in the acquisition ledger and backlog. Six prior usage conditions are preserved, with Shake Shack a seventh separate review item. Availability is distinct from permission; no affiliation or endorsement is asserted. The November standalone 84-brand gallery remains a historical artifact; the preview-only gallery reflects all 100 brands.

## Corrections, formats and seasonal guidance

- Blaze’s current official brand rate is 20% of qualifying net sales, excluding alcohol and delivery; direct online carryout instructions are retained.
- Raising Cane’s uses current official 15% qualifying-net-sales instructions and current request routing; blocked portal history remains in the research record.
- Jeremiah’s obsolete source is replaced by its official community-fundraising URL; shop-specific terms remain separate.
- Existing Dave & Buster’s adds a separately sourced $20 digital Power Card format with 80–100 chips depending on redemption location and 50% organization proceeds. Existing Chuck E. Cheese adds $25/60-point digital passes with 20% proceeds before processing deductions. These are beneficiary benefits, not publisher commission, and are not proof of local event participation.
- Noodles’ $10 / 50% voucher format is verified only for participating MN, MT, NE, ND and SD locations; processing/check deductions are disclosed. It is separated from the 20% restaurant-night program and excluded from North Carolina local suggestions.
- Givebutter’s existing Giving Tuesday match now expires at its exact December 2, 2026, 5:59 a.m. ET cutoff, rather than the end of that day. Verification, Wallet, excluded-transaction and settlement conditions remain visible. GlobalGiving’s proportional $500,000 incentive pool and $15,000 prizes are bounded to December 1 midnight EST–December 2 noon EST and limited to already eligible vetted projects; the November 24 new-project deadline is explicit. Neither is publisher income or a guaranteed universal match.
- Shared dated-term handling now respects timestamp timezones and refreshes labels on resumed/open pages. Date-only windows retain inclusive behavior. Panera’s already modeled December 1–21 30% promotion remains location-specific, with advance booking and $150 qualifying-sales rules; no universal local promotional participation is invented.
- December recommendations emphasize year-end eligibility and confirmed shipping cutoffs. Spring guidance uses Dutch Mill’s recurring December 1–May 15 selling window and mid-March–June shipping, with current-catalog confirmation; it is not a new guaranteed 2027 promotion. Expired MOD and 2025 Avatar promotions are not recycled.

All seven provider alerts were evaluated; see [provider-corrections.json](provider-corrections.json):

| Alert | Release disposition |
| --- | --- |
| Noodles voucher format | Qualified resolution; five-state restriction, no Wake availability |
| Little Caesars | Partial correction: current Classic Meal Deal $7 profit only; other SKU margins remain unresolved |
| Harris Teeter | Open; expired named-beneficiary round-up does not prove open school enrollment |
| Kendra Scott | Open; live intake and local agreement unresolved |
| Panera | Open; payout timing and organizer-document conflicts remain |
| Publix | Open; failed landing and old school PDF do not establish open enrollment |
| World’s Finest Chocolate | Open; exactly 200-case margin remains unspecified |

## Monetization readiness and remaining research

The existing commercial-research schema, relationship labels, disclosure, sponsored-link attributes and consent-gated `provider_outbound_click` event are reused. Top and bottom profile CTAs now share a single destination selector. An affiliate URL is eligible only with approved research status, an affiliate relationship, required disclosure and an HTTPS approved destination. Program-specific links retain their program destinations and existing click instrumentation; no guessed deep-link tracking is introduced.

Fundraising.com, Donorbox, Read-A-Thon and Instrumentl now have sourced internal readiness records. Every approved destination remains null and existing affiliation types remain unchanged. Fundraising.com’s 5% applies to eligible paid invoices; Donorbox’s 15% applies to qualifying fees for three years, with threshold wording unresolved; Read-A-Thon requires qualifying net donations and publisher/public-link permission; Instrumentl’s rate remains unknown. No application, outreach, account signup, tracking URL or affiliate activation occurred. Existing editorial ordering and Finder scoring are unchanged.

The full monetization report remains the backlog for additional publishers and formats. Fundraise Up, GiveSignup/RunSignup, Custom Ink, Streamlabs Ultra, Barnes & Noble and other qualified leads require their stated acceptance, rate, product-exclusion or contract checks before activation. Panda and participant-only programs do not establish independent-publisher compensation. Regal, AMC, ThriftBooks, Give Lively, Instacart, Mixbook and other proposed formats retain the report’s explicit intake questions; missing prices, exclusions, cost/processing details, ownership or location evidence are not invented. The classroom wishlist, Chuck E. Cheese location tier boundary, Booster destination review, changing RaiseRight bonuses and stale ABC referral offer remain research work. This release does not claim every proposed research lead is publication-ready.

## Validation and staging

**Final result: PASS.** All 178 automated tests passed. Both build modes passed; live staging verified all 100 profiles, 98 asset checksums, the exact 111-record local payload, 128 sitemap URLs, 39 legacy routes and 78 direct redirect variants. All three staging browser suites passed: 38 local-search viewport checks, 18 branding checks and 25 broader viewport/date observations. Exact Giving Tuesday cutoffs were tested on already-open pages as well as seasonal and local-search views. Initial propagation briefly exposed the previous build; all final checks passed against the new version.

Final results and the staging deployment receipt are recorded in [validation-results.json](validation-results.json). Validation covers automated tests, baseline preservation, idempotent intake, preview/production build modes, SEO/indexing, local evidence, branding integrity, responsive layouts, accessibility interactions, exact expiration boundaries, Finder, comparison, search, consent, legacy redirects and no-JavaScript fallbacks. Production-mode build validation uses the repository’s test Measurement ID only; staging is rebuilt with analytics inactive. No test identifier is deployed as a real production analytics configuration.

Owner approval remains required before main merge or production deployment. Residual evidence issues do not block this qualified staging publication: 11 held geographic leads, four held new identities, five open plus one partial provider alert, three missing official logos, seven separately recorded logo usage conditions, and all commercial approval/contract requirements.
