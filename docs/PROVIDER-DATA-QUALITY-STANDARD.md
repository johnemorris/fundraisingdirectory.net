# Provider Data Quality Standard — FundraisingDirectory.net

**Document Status:** Permanent Canonical Standard  
**Effective Date:** 2026-12-17  
**Applies To:** All canonical provider records (`src/content/providers/*.yaml`), fundraising programs, onboarding workflows (`scripts/provider-intake.ts`), and comparison views (`src/data/providerComparison.ts`).

---

## 1. Purpose and Core Principle

FundraisingDirectory.net exists to help schools, teams, nonprofits, faith groups, and community organizations compare fundraising options with verified, decision-grade facts.

A provider is **not** considered fully researched merely because a canonical YAML record exists or its homepage URL resolves. Missing information must never be cosmetically concealed, fabricated, or misclassified as "Not applicable" to inflate completeness metrics.

---

## 2. Minimum Provider Identification Requirements

Every canonical provider record must establish:
- **Unique IDs:** `meta.id` (`prov_XXXXXX`), `identity.slug` (unique lowercase kebab-case), and `identity.brand_id` when brand assets exist.
- **Official Name & Aliases:** `identity.name` and any common `identity.aliases` / `identity.legal_name`.
- **Official Destinations:** Verified `identity.website` (HTTP 200 canonical URL) and `identity.fundraising_url` (or `null` if identical/none).
- **Public Contact (when available):** `identity.contact.email`, `phone`, or `notes` for editorial verification and outreach.
- **Lifecycle & Provenance:** Valid `status.lifecycle` (`active`, `inactive`, `uncertain`, `historical`) and `provenance.discovered_via` / `intake_origins`.

---

## 3. Canonical Provider and Program Data Requirements

- **Single Canonical Source of Truth:** All directory cards, profiles, Finder scoring, and side-by-side comparisons must derive from `src/content/providers/*.yaml` via `src/data/providerSchema.ts`, `src/data/providerComparison.ts`, and `src/data/providerPresentation.ts`. Never create parallel provider data stores.
- **Provider vs. Program Attribution:**
  - Use `economics_mode: "inherit-provider"` when all programs share identical provider-level economics (`provider.economics`).
  - Use `economics_mode: "program-specific"` when programs have distinct fees, profit splits, minimums, or timing (e.g., direct-sale vs. online store).
  - Never duplicate identical economics across both `provider.economics` and `program.economics`.
- **Taxonomy Integrity:** Only use approved IDs from `src/data/taxonomies/*` (`FUNDRAISING_METHODS`, `PRODUCTS_SERVICES`, `ORGANIZATION_TYPES`, `CHANNELS`, `FULFILLMENT_TYPES`, `INVENTORY_MODELS`, `UPFRONT_COSTS`).

---

## 4. Method-Specific Attribute Requirements (7-Section Comparison Schema)

Applicability is governed canonically by `src/data/methodApplicability.ts`. Attributes are tiered as **Required**, **Recommended**, or **Optional** across all 14 fundraising methods:

| Section | Attribute | Applicable Methods | Tier |
|---|---|---|---|
| **Pricing & Financial** | `platform-fee` | `crowdfunding`, `direct-donations`, `peer-to-peer`, `pledge-athon`, `auctions`, `giving-matching`, `sponsorships` | Required |
| | `processing-fee` | Same digital platform methods (plus documented online processing) | Required |
| | `proceeds-profit` | `product-sales`, `restaurant-business-partnerships`, `everyday-passive-fundraising`, `collection-reuse-fundraising`, `in-kind-resource-fundraising`, physical `events-activities` | Required |
| | `upfront-cost` | All 14 methods | Required |
| | `minimum-commitment` | `product-sales`, `restaurant-business-partnerships`, `collection-reuse-fundraising`, `events-activities`, `in-kind-resource-fundraising`, `sponsorships`, `everyday-passive-fundraising` | Recommended |
| **Timing & Operations** | `setup-lead-time` | All 14 methods | Recommended |
| | `payout-timing` | All methods except pure `in-kind-resource-fundraising` | Required |
| | `fulfillment-time` | `product-sales`, `in-kind-resource-fundraising`, `collection-reuse-fundraising` | Recommended |
| | `fulfillment-method` | `product-sales`, `in-kind-resource-fundraising`, `collection-reuse-fundraising`, `events-activities`, `auctions`, `everyday-passive-fundraising`, `restaurant-business-partnerships` | Required |
| | `channels` | All 14 methods | Required |
| **Eligibility** | `legal-status` | All 14 methods | Required |
| | `age-grade` | All 14 methods (when `requirements.status === "known"`) | Optional |
| | `group-size` | All 14 methods (when `requirements.status === "known"`) | Optional |
| | `geography` | All 14 methods | Required |
| **Methods** | `approaches` | All 14 methods | Required |
| | `products-services` | Purchase/product/event/restaurant methods | Recommended |
| | `program-count` | All 14 methods | Required |
| **Program Details** | `program-summary` | All 14 methods | Required |
| | `online-ordering` | `product-sales`, `restaurant-business-partnerships`, `everyday-passive-fundraising`, `events-activities`, `auctions` | Recommended |
| | `inventory-model` | `product-sales`, `in-kind-resource-fundraising`, `collection-reuse-fundraising`, `everyday-passive-fundraising` | Recommended |
| **Restrictions** | `financial-conditions` | All 14 methods (when `economics.status === "known"`) | Recommended |
| | `participation-restrictions` | All 14 methods (when `requirements.status === "known"`) | Recommended |
| **Sources** | `verification-status`, `last-verified`, `sources` | All 14 methods | Required |

---

## 5. Official-Source Research Methodology

Research must prioritize primary official sources in the following hierarchy:
1. Official provider fundraising program pages
2. Official FAQs and help-center articles
3. Official pricing and fee schedules
4. Official terms and conditions
5. Official fundraising guides and downloadable brochures/PDFs
6. Official eligibility and participation forms
7. Official provider support documentation or direct written provider confirmation

**Prohibited shortcuts:**
- Never bypass access controls, paywalls, or anti-bot/CAPTCHA gates.
- Never submit fake organizer applications or contact forms to extract pricing.
- Never extrapolate one franchise location's or one program's terms to an entire brand without primary confirmation.

---

## 6. Evidence, Citation, and Verification-Date Requirements

Every newly populated factual attribute must be traceable to at least one source in `verification.sources`:
- Record `id` (`src_XXXXXX`), `type`, canonical `url`, `title`, `checked_at` (`YYYY-MM-DD`), `status`, `supports[]` claim paths, and concise `notes`.
- **Verification Dates:** Only update `status.last_verified_at` and `source.checked_at` when the record or source has actually been re-verified against live official documentation. Never bulk-refresh dates without inspection.
- **No Unverified Inference:** Do not assume `$0` upfront cost, `0%` fees, nationwide availability, or guaranteed earnings when official documentation is silent.

---

## 7. Applicability Rules and Unknown-Information Rules

Four canonical `RESEARCH_STATES` govern `economics`, `requirements`, `timing`, and `logistics`:
1. `known` — Verified from official sources.
2. `researched-unknown` — Official sources were thoroughly checked and do not publicly disclose the term (e.g., franchise-variable restaurant giveback or custom quote-based platform pricing).
3. `not-applicable` — The attribute genuinely does not apply to the fundraising method (per Section 4).
4. `not-researched` — Investigation has not yet been completed.

**Strict Guardrail:** Unknown information (`not-researched` or `researched-unknown`) must **never** be classified as `not-applicable` or silently masked via unrelated fallback fields (such as falling back from `requirements.legal_status` to `classification.organizations` when `requirements.status !== "known"`).

---

## 8. Treatment of Conditional, Range-Based, and Conflicting Information

- **Ranges & Tiers:** Use `percentage-range`, `amount-range`, `tiered`, or `variable` schemas to preserve exact conditions (e.g., `20%–25%` standard vs. dated promotion `effective_window`).
- **Geographic & Location Caveats:** Set `geographic_restriction.location_participation_required: true` when local franchise participation varies.
- **Conflicting Official Sources:** When two official pages disagree (e.g., differing payout day counts on FAQ vs. Terms), do not pick an unsupported winner. Leave the disputed structured field `null`, document both citations in `notes`, and set `verification.review_status: "needs-recheck"` (or `"disputed"`).

---

## 9. Provider Outreach Requirements

When official documentation leaves required or high-impact decision attributes (`proceeds-profit`, `platform-fee`, `processing-fee`, `upfront-cost`, `minimum-commitment`, `payout-timing`) in `researched-unknown`:
- Queue the provider in the prioritized outreach report (`reports/provider-outreach-*.md`).
- Never ask questions already answered in official documentation.
- Do not send outreach emails without explicit owner authorization.

---

## 10. Publication Eligibility vs. Complete Research Coverage

- **Publication Eligibility:** A legitimate active provider may be published when:
  1. Identity, official website, method classification, and geography are verified;
  2. At least one primary official source is recorded;
  3. All schema validations (`providerSchema`) pass; and
  4. Any undisclosed attributes are explicitly marked `researched-unknown` (not fabricated or masked).
- **Complete Research Coverage (`anchor-quality`):** Requires `economics`, `requirements`, `timing`, and `logistics` to be `known` (or documented `researched-unknown` / `not-applicable` where genuinely undisclosed/irrelevant) with claim-level `supports[]` citations.

---

## 11. Documented Exception Procedures and Re-Verification

- **Exceptions:** Providers with `needs-recheck` or `disputed` claims (e.g., conflicting payout windows, discontinued/404 landing pages) must be logged in release correction ledgers (e.g., `docs/releases/*/provider-corrections.json`) and surfaced with appropriate caveats.
- **Re-Verification Cadence:**
  - High-traffic / featured / dated-promotion providers: every **90 days**.
  - Standard active providers: every **180 days**.
  - Any provider with `review_status: "needs-recheck"` or `"stale"`: prioritized in the next release cycle.

---

## 12. Editorial Review and New-Provider Onboarding Checklist

Integrated into `scripts/provider-intake.ts` (`validateCanonicalCandidate` in `src/lib/provider-intake/validate.ts`):

- [ ] Canonical `prov_XXXXXX` and `prog_XXXXXX` IDs assigned; no duplicate slug/website.
- [ ] Primary official sources (`official-website`, `official-program-page`, `terms-or-fees`) verified HTTP 200 with `checked_at`.
- [ ] Method-specific **Required** attributes populated or explicitly documented as `researched-unknown`.
- [ ] `upfront_cost`, `online_ordering`, `inventory_model`, and `fulfillment` set accurately (avoiding `unknown` when verifiable).
- [ ] Provider-level vs. program-level `economics_mode` properly attributed without duplication.
- [ ] `npm run intake:validate`, `npm test`, and `npm run build` pass without errors.

---

## 13. Automated Source Monitoring Prerequisites

The canonical schema (`src/data/providerSchema.ts`) already supports:
- **Last source check:** `verification.sources[].checked_at`
- **Last factual verification & provider review:** `status.last_verified_at` and `status.next_review_at`
- **Source URL:** `verification.sources[].url`
- **Verification method / source type:** `verification.sources[].type`
- **Verification status:** `verification.sources[].status` and `verification.sources[].supports[].status` (`current | stale | disputed | needs-recheck`)

To support automated source monitoring without duplicating metadata:
1. **Implemented Workflow (`npm run providers:monitor`):** Automated checks are documented in [PROVIDER-SOURCE-MONITORING.md](file:///Users/mojo/repos/projects/fundraisingdirectory.net/docs/PROVIDER-SOURCE-MONITORING.md) and persist fingerprints, `ETag`/`Last-Modified`, and check timestamps in `reports/monitoring/source-monitor-state.json`.
2. **Separation of Check vs. Factual Re-Verification:** Automated runners never modify `status.last_verified_at` or `src/content/providers/*.yaml`. Only manual verification after reviewing `reports/monitoring/manual-review-queue.md` updates `status.last_verified_at`.
