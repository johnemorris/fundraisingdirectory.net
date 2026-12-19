import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import {
  ATTRIBUTE_APPLICABILITY_RULES,
  getMethodApplicabilityMatrix,
} from "../src/data/methodApplicability.ts";
import {
  COMPARISON_SECTIONS,
  collectProviderComparisonDataGaps,
  computeCanonicalCompleteness,
  structuredComparisonRecord,
} from "../src/data/providerComparison.ts";
import { providerSchema } from "../src/data/providerSchema.ts";
import { FUNDRAISING_METHODS } from "../src/data/taxonomies/methods.ts";
import { validateCanonicalCandidate } from "../src/lib/provider-intake/validate.ts";

const PROVIDERS_DIR = path.resolve("src/content/providers");

function loadActiveProviders() {
  return fs
    .readdirSync(PROVIDERS_DIR)
    .filter((file) => file.endsWith(".yaml"))
    .sort()
    .map((file) => yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, file), "utf8")))
    .filter((provider) => !provider.meta.deleted && provider.status.lifecycle === "active");
}

function loadProvider(slug) {
  return yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, `${slug}.yaml`), "utf8"));
}

test("all active providers pass canonical schema, have sources, and none remain unassessed", () => {
  const providers = loadActiveProviders();
  assert.equal(providers.length, 104);

  for (const provider of providers) {
    const parsed = providerSchema.safeParse(provider);
    assert.ok(parsed.success, `Schema validation failed for ${provider.identity.slug}`);
    assert.ok(provider.verification.sources.length >= 1, `Missing sources for ${provider.identity.slug}`);
    assert.notEqual(
      provider.verification.completeness,
      "unassessed",
      `Provider ${provider.identity.slug} must not remain unassessed`,
    );
  }
});

test("method-specific applicability matrix covers all 14 fundraising methods and 25 comparison rows", () => {
  const matrix = getMethodApplicabilityMatrix();
  assert.equal(Object.keys(matrix).length, FUNDRAISING_METHODS.length);

  const comparisonKeys = COMPARISON_SECTIONS.flatMap((s) => s.rows.map((r) => r.key));
  assert.equal(ATTRIBUTE_APPLICABILITY_RULES.length, comparisonKeys.length);

  for (const method of FUNDRAISING_METHODS) {
    for (const key of comparisonKeys) {
      assert.ok(key in matrix[method], `Missing applicability entry for ${method}.${key}`);
    }
  }

  assert.equal(matrix["restaurant-business-partnerships"]["platform-fee"].applicable, false);
  assert.equal(matrix["restaurant-business-partnerships"]["proceeds-profit"].applicable, true);
  assert.equal(matrix["crowdfunding"]["platform-fee"].applicable, true);
  assert.equal(matrix["crowdfunding"]["inventory-model"].applicable, false);
});

test("unknown requirements or economics never masquerade as not-applicable or known", () => {
  const synthetic = structuredClone(loadProvider("double-good"));
  synthetic.programs[0].requirements = {
    status: "not-researched",
    legal_status: [],
    age_range: null,
    grade_range: null,
    participation_requirements: [],
    minimum_group_size: null,
    minimum_order: null,
    minimum_sales: null,
    other_restrictions: [],
    editorial_summary: null,
  };
  synthetic.programs[0].economics = {
    status: "researched-unknown",
    arrangements: [],
    notes: [],
  };

  const record = structuredComparisonRecord(synthetic);
  assert.equal(record.cells["legal-status"].state, "unavailable");
  assert.equal(record.cells["age-grade"].state, "unavailable");
  assert.equal(record.cells["group-size"].state, "unavailable");
  assert.equal(record.cells["participation-restrictions"].state, "unavailable");
  assert.equal(record.cells["financial-conditions"].state, "unavailable");
  assert.equal(record.cells["proceeds-profit"].state, "unavailable");
  assert.equal(record.cells["proceeds-profit"].value, "Not disclosed");
});

test("enriched providers preserve conditional/range values and provider vs program attribution", () => {
  const charleston = structuredComparisonRecord(loadProvider("charleston-wrap"));
  assert.equal(charleston.cells["proceeds-profit"].state, "known");
  assert.match(charleston.cells["proceeds-profit"].value, /40–50%/);
  assert.equal(charleston.cells["upfront-cost"].state, "known");

  const doubleGood = structuredComparisonRecord(loadProvider("double-good"));
  assert.equal(doubleGood.cells["proceeds-profit"].value, "50%");
  assert.equal(doubleGood.cells["payout-timing"].state, "known");

  const fundraisingCom = structuredComparisonRecord(loadProvider("fundraising-com"));
  assert.equal(fundraisingCom.cells["program-count"].value, "4 programs");
  assert.equal(fundraisingCom.cells["proceeds-profit"].state, "known");

  const gofundme = structuredComparisonRecord(loadProvider("gofundme"));
  assert.equal(gofundme.cells["platform-fee"].value, "0%");
  assert.equal(gofundme.cells["payout-timing"].state, "known");
});

test("completeness calculations and gap collection exclude non-applicable cells", () => {
  const chipotle = structuredComparisonRecord(loadProvider("chipotle-community-fundraising"));
  assert.equal(chipotle.cells["platform-fee"].state, "not-applicable");
  assert.equal(chipotle.cells["processing-fee"].state, "not-applicable");
  assert.equal(chipotle.cells["fulfillment-time"].state, "not-applicable");
  assert.equal(chipotle.cells["inventory-model"].state, "not-applicable");

  const gaps = collectProviderComparisonDataGaps([loadProvider("99pledges")]);
  assert.ok(gaps.length <= 1);
});

test("onboarding validation emits quality-standard warnings for unassessed or incomplete records", () => {
  const draft = structuredClone(loadProvider("double-good"));
  draft.verification.completeness = "unassessed";
  draft.programs[0].timing.status = "not-researched";
  draft.programs[0].timing.setup_lead_time = null;
  draft.programs[0].timing.campaign_duration = null;
  draft.programs[0].timing.fulfillment_time = null;
  draft.programs[0].timing.funds_available_time = null;
  draft.programs[0].timing.payout_time = null;
  draft.programs[0].timing.notes = [];

  const issues = validateCanonicalCandidate(draft);
  const codes = new Set(issues.map((i) => i.code));
  assert.ok(codes.has("unassessed-completeness"));
  assert.ok(codes.has("unresearched-timing"));
  assert.ok(codes.has("missing-required-comparison-attribute"));
});

test("standardized unavailable display states distinguish Not disclosed, Pending verification, Contact provider, and Not applicable", () => {
  const pending = structuredClone(loadProvider("double-good"));
  pending.programs[0].economics = { status: "not-researched", arrangements: [], notes: [] };
  const pendingRec = structuredComparisonRecord(pending);
  assert.equal(pendingRec.cells["proceeds-profit"].value, "Pending verification");
  assert.equal(pendingRec.cells["proceeds-profit"].unavailableReason, "pending-verification");

  const notDisclosed = structuredClone(loadProvider("double-good"));
  notDisclosed.programs[0].economics = { status: "researched-unknown", arrangements: [], notes: [] };
  const notDisclosedRec = structuredComparisonRecord(notDisclosed);
  assert.equal(notDisclosedRec.cells["proceeds-profit"].value, "Not disclosed");
  assert.equal(notDisclosedRec.cells["proceeds-profit"].unavailableReason, "not-disclosed");

  const snapRaise = structuredComparisonRecord(loadProvider("snap-raise"));
  assert.equal(snapRaise.cells["platform-fee"].value, "Contact provider");
  assert.equal(snapRaise.cells["platform-fee"].unavailableReason, "contact-provider");
  assert.equal(snapRaise.cells["proceeds-profit"].value, "Not applicable");
  assert.equal(snapRaise.lastReviewedAt, "2026-12-18");

  const missingReview = structuredClone(loadProvider("double-good"));
  missingReview.status.last_verified_at = undefined;
  assert.equal(structuredComparisonRecord(missingReview).lastReviewedAt, null);
});

test("comparison component renders unified review dates, disclaimer, and fixed colgroup layout", () => {
  const compSource = fs.readFileSync("src/components/ProviderComparison.astro", "utf8");
  assert.match(compSource, /Reviewed \$\{formatProviderDate\(record\.lastReviewedAt\)\}/);
  assert.match(compSource, /Platform fees, processing fees, and product profits describe different economic models\./);
  assert.match(compSource, /table-layout:\s*fixed/);
  assert.match(compSource, /document\.createElement\("colgroup"\)/);
  assert.match(compSource, /compare-unified-header/);
});

test("ANTI-13E: all active providers have valid review dates, Publix & Harris Teeter are inactive, and completeness/evidence metrics separate substantive vs admin", () => {
  const allFiles = fs.readdirSync(PROVIDERS_DIR).filter((f) => f.endsWith(".yaml")).sort();
  const allProviders = allFiles.map((f) => yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, f), "utf8")));
  const summary = computeCanonicalCompleteness(allProviders);

  assert.equal(summary.totalProviders, 106);
  assert.equal(summary.activeProviders, 104);
  assert.equal(summary.inactiveProviders, 2);
  assert.equal(summary.uncertainProviders, 0);
  assert.equal(summary.inactiveOrUncertainProviders, 2);
  assert.equal(summary.activePrograms, 144);
  assert.equal(summary.substantiveApplicableCells, 1697);
  assert.equal(summary.substantiveKnownCells, 1347);
  assert.equal(summary.substantiveCompletenessPct, 79.38);
  assert.equal(summary.administrativeApplicableCells, 312);
  assert.equal(summary.administrativeKnownCells, 312);
  assert.equal(summary.administrativeCompletenessPct, 100);
  assert.equal(summary.applicableCells, 2009);
  assert.equal(summary.knownCells, 1659);
  assert.equal(summary.legacyOverallCompletenessPct, 82.58);
  assert.equal(summary.providersWithCurrentSources, 103);
  assert.equal(summary.providersWithCurrentSourcesPct, 99.04);
  assert.equal(summary.knownSubstantiveFieldsOnProvidersWithCurrentSources, 1336);
  assert.equal(summary.claimLevelEvidenceCoverage.measured, false);
  assert.equal(summary.claimLevelEvidenceCoverage.status, "not-measured");

  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  for (const provider of loadActiveProviders()) {
    assert.match(provider.status.last_verified_at, dateRe, `${provider.identity.slug} invalid last_verified_at`);
    const maxSrcDate = provider.verification.sources.map((s) => s.checked_at).filter(Boolean).sort().pop();
    assert.ok(maxSrcDate, `${provider.identity.slug} missing source checked_at`);
    assert.ok(
      provider.status.last_verified_at <= maxSrcDate,
      `${provider.identity.slug} last_verified_at (${provider.status.last_verified_at}) exceeds latest source check (${maxSrcDate})`,
    );
  }

  const publixRaw = loadProvider("publix");
  assert.equal(publixRaw.status.lifecycle, "inactive");
  assert.equal(publixRaw.status.inactive_since, "2025-06-29");
  assert.equal(publixRaw.programs[0].lifecycle, "discontinued");
  assert.equal(publixRaw.programs[0].discontinued_at, "2025-06-29");
  assert.equal(publixRaw.identity.fundraising_url, null);
  const publix = structuredComparisonRecord(publixRaw);
  assert.equal(publix.cells["proceeds-profit"].state, "not-applicable");
  assert.equal(publix.cells["minimum-commitment"].state, "not-applicable");
  assert.equal(loadProvider("grantstation").programs[0].url, "https://grantstation.com/why-join/member-benefits");

  const outreachReport = JSON.parse(fs.readFileSync("reports/provider-outreach-2026-12-17.json", "utf8"));
  assert.equal(outreachReport.providers.some((p) => p.slug === "publix"), false);
  assert.ok(outreachReport.providers.every((p) => ["high", "medium", "low"].includes(p.outreachPriority)));
});

test("standard and hybrid provider profiles share the unified ProviderHero component", () => {
  const slugPage = fs.readFileSync("src/pages/providers/[slug].astro", "utf8");
  const hybridProfile = fs.readFileSync("src/components/ProviderHybridProfile.astro", "utf8");
  const hero = fs.readFileSync("src/components/ProviderHero.astro", "utf8");

  assert.match(slugPage, /<ProviderHero/);
  assert.match(hybridProfile, /<ProviderHero/);
  assert.match(hero, /Visit \{identity\.name\}/);
  assert.match(hero, /Last reviewed/);
  assert.match(hero, /buildProviderAtAGlanceRows/);
});
