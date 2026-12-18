import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import yaml from "js-yaml";
import { buildProviderAtAGlanceChips, buildProviderAtAGlanceRows } from "../src/data/providerAtAGlance.ts";
import {
  collectProviderComparisonDataGaps,
  COMPARISON_SECTIONS,
  structuredComparisonRecord,
} from "../src/data/providerComparison.ts";

const PROVIDERS_DIR = path.resolve("src/content/providers");

function loadProvider(slug) {
  const filePath = path.join(PROVIDERS_DIR, `${slug}.yaml`);
  return yaml.load(fs.readFileSync(filePath, "utf8"));
}

test("at-a-glance chips cap at 3 facts and never emit research placeholders across all active providers", () => {
  const files = fs.readdirSync(PROVIDERS_DIR).filter((file) => file.endsWith(".yaml"));
  let activeCount = 0;

  for (const file of files) {
    const provider = yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, file), "utf8"));
    if (provider.meta?.deleted || provider.status?.lifecycle !== "active") continue;
    activeCount++;

    const chips = buildProviderAtAGlanceChips(provider, { referenceDate: "2026-12-17T00:00:00Z" });
    assert.ok(chips.length <= 3, `${provider.identity.slug} exceeded 3 chips`);

    for (const chip of chips) {
      assert.ok(chip.label.length > 0 && chip.value.length > 0);
      assert.doesNotMatch(
        `${chip.label} ${chip.value}`,
        /not yet researched|not published|not applicable|unknown/i,
        `${provider.identity.slug} leaked placeholder text in chip`,
      );
    }
  }

  assert.ok(activeCount >= 100);
});

test("distinguishes platform fees, processing fees, tiered profits, and financial qualifiers", () => {
  const pledges99 = buildProviderAtAGlanceChips(loadProvider("99pledges"));
  assert.deepEqual(
    pledges99.map((chip) => `${chip.kind}:${chip.label}:${chip.value}`),
    [
      "platform-fee:Platform fee:0%",
      "timing:Payout:1–4 business days",
      "processing-fee:Processing fee:3.49%",
    ],
  );

  const donorsChoose = buildProviderAtAGlanceChips(loadProvider("donorschoose"));
  assert.equal(donorsChoose[0].kind, "platform-fee");
  assert.equal(donorsChoose[0].value, "0% (optional)");
  assert.equal(donorsChoose[1].kind, "timing");
  assert.equal(donorsChoose[2].kind, "eligibility");
  assert.equal(donorsChoose[2].value, "Schools & education");

  const chocolate = buildProviderAtAGlanceChips(loadProvider("worlds-finest-chocolate"));
  assert.equal(chocolate[0].kind, "financial-benefit");
  assert.equal(chocolate[0].label, "Profit");
  assert.equal(chocolate[0].value, "40–50% (tiered)");

  const square1 = buildProviderAtAGlanceChips(loadProvider("square-1-art"));
  assert.equal(square1[0].value, "25–38% (tiered)");
});

test("omits unavailable or needs-recheck claims without fabricating facts", () => {
  const unresearched = structuredClone(loadProvider("snap-raise"));
  unresearched.programs[0].upfront_cost = "unknown";
  unresearched.programs[0].economics = { status: "not-researched", arrangements: [], notes: [] };
  unresearched.programs[0].requirements = {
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
  unresearched.programs[0].timing = {
    status: "not-researched",
    setup_lead_time: null,
    campaign_duration: null,
    fulfillment_time: null,
    funds_available_time: null,
    payout_time: null,
    notes: [],
  };
  const chips = buildProviderAtAGlanceChips(unresearched);
  assert.ok(chips.length <= 3);
  assert.equal(
    chips.some((chip) => chip.kind === "financial-benefit" || chip.kind === "timing" || chip.kind === "eligibility"),
    false,
  );

  const littleCaesars = buildProviderAtAGlanceChips(loadProvider("little-caesars-fundraising"));
  assert.deepEqual(littleCaesars, []);
});

test("surfaces eligibility restrictions and alternative operational facts", () => {
  const zeffy = buildProviderAtAGlanceChips(loadProvider("zeffy"));
  assert.deepEqual(
    zeffy.map((chip) => `${chip.label}: ${chip.value}`),
    [
      "Platform fee: 0%",
      "Payout: Up to 2 business days",
      "Eligibility: Nonprofit",
    ],
  );

  const bricks = buildProviderAtAGlanceChips(loadProvider("bricks-r-us"));
  assert.deepEqual(
    bricks.map((chip) => `${chip.kind}`),
    ["timing", "upfront-cost", "fulfillment"],
  );
});

test("canonical ProviderCard is reused by ProviderDirectory and Finder serialization", () => {
  const cardSource = fs.readFileSync("src/components/ProviderCard.astro", "utf8");
  const directorySource = fs.readFileSync("src/components/directory/ProviderDirectory.astro", "utf8");
  const finderSource = fs.readFileSync("src/data/finderProviders.ts", "utf8");

  assert.match(cardSource, /ProviderAtAGlanceRow|buildProviderAtAGlanceRows/);
  assert.match(cardSource, /at-a-glance-rows/);
  assert.match(cardSource, /provider-view-action/);
  assert.doesNotMatch(cardSource, /showResearchStatus/);
  assert.doesNotMatch(cardSource, /Verification pending/);
  assert.match(directorySource, /import ProviderCard from "\.\.\/\.\.\/components\/ProviderCard\.astro"/);
  assert.doesNotMatch(directorySource, /<article class:list=\{\["provider-card"/);
  assert.match(finderSource, /buildProviderAtAGlanceChips/);
});

test("buildProviderAtAGlanceRows returns 3 predictable slots with muted dash and accessible explanation for missing facts", () => {
  const pledges99 = buildProviderAtAGlanceRows(loadProvider("99pledges"));
  assert.equal(pledges99.length, 3);
  assert.deepEqual(
    pledges99.map((row) => [row.slot, row.label, row.value, row.missing]),
    [
      ["primary-financial", "Platform fee", "0%", false],
      ["fees-commitment", "Processing fee", "3.49%", false],
      ["timing-eligibility", "Payout", "1–4 business days", false],
    ],
  );

  const unresearchedRows = structuredClone(loadProvider("snap-raise"));
  unresearchedRows.programs[0].upfront_cost = "unknown";
  unresearchedRows.programs[0].economics = { status: "not-researched", arrangements: [], notes: [] };
  unresearchedRows.programs[0].requirements = {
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
  unresearchedRows.programs[0].timing = {
    status: "not-researched",
    setup_lead_time: null,
    campaign_duration: null,
    fulfillment_time: null,
    funds_available_time: null,
    payout_time: null,
    notes: [],
  };
  const missingRows = buildProviderAtAGlanceRows(unresearchedRows);
  assert.equal(missingRows.length, 3);
  assert.equal(missingRows[0].value, "Pending verification");
  assert.equal(missingRows[0].missing, true);
  assert.match(missingRows[0].ariaLabel, /Not established in verified sources/);
  assert.equal(missingRows[1].value, "Pending verification");
  assert.equal(missingRows[2].value, "Pending verification");

  const littleCaesars = buildProviderAtAGlanceRows(loadProvider("little-caesars-fundraising"));
  assert.equal(littleCaesars.length, 3);
  assert.ok(littleCaesars.every((row) => row.missing && row.value === "Pending verification"));
  assert.match(littleCaesars[0].ariaLabel, /Not yet verified/);

  const snapRaiseRows = buildProviderAtAGlanceRows(loadProvider("snap-raise"));
  assert.equal(snapRaiseRows[0].label, "Platform fee");
  assert.equal(snapRaiseRows[0].value, "Contact provider");
});

test("consolidated comparison toolbar lives in directory/sticky toolbars and comparison table is collapsible without sharing controls", () => {
  const directorySource = fs.readFileSync("src/components/directory/ProviderDirectory.astro", "utf8");
  const comparisonSource = fs.readFileSync("src/components/ProviderComparison.astro", "utf8");

  assert.match(directorySource, /data-directory-compare-bar/);
  assert.match(directorySource, /Compare selected \(0\/4\)/);
  assert.match(directorySource, /data-compare-clear/);
  assert.match(directorySource, /data-directory-compare-compact-host/);

  assert.doesNotMatch(comparisonSource, /compare-controls\.has-selection/);
  assert.doesNotMatch(comparisonSource, /Share selection/);
  assert.doesNotMatch(comparisonSource, /Copy comparison link/);
  assert.match(comparisonSource, /data-compare-panel hidden/);
  assert.match(comparisonSource, /data-compare-collapse/);
  assert.match(comparisonSource, /openButton\.disabled\s*=\s*selected\.length\s*<\s*2/);
  assert.match(comparisonSource, /clearButton\.disabled\s*=\s*selected\.length\s*===\s*0/);
});

test("structured comparison schema aligns 7 sections and distinguishes known, unavailable, and not-applicable", () => {
  assert.deepEqual(
    COMPARISON_SECTIONS.map((section) => [section.id, section.defaultOpen]),
    [
      ["pricing", true],
      ["timing", true],
      ["eligibility", true],
      ["methods", false],
      ["program-details", false],
      ["restrictions", false],
      ["sources", false],
    ],
  );

  const pledges99 = structuredComparisonRecord(loadProvider("99pledges"));
  assert.equal(pledges99.cells["platform-fee"].state, "known");
  assert.equal(pledges99.cells["platform-fee"].value, "0%");
  assert.equal(pledges99.cells["proceeds-profit"].state, "not-applicable");
  assert.equal(pledges99.cells["proceeds-profit"].value, "Not applicable");

  const snapRaise = structuredComparisonRecord(loadProvider("snap-raise"));
  assert.equal(snapRaise.cells["platform-fee"].state, "unavailable");
  assert.equal(snapRaise.cells["platform-fee"].value, "Contact provider");

  const gaps = collectProviderComparisonDataGaps([loadProvider("99pledges"), loadProvider("snap-raise")]);
  assert.ok(gaps.some((entry) => entry.slug === "snap-raise" && entry.missingAttributes.length > 0));
});

test("ANTI-12B review fixes: split dropdown, column removal, URL precedence, nav underline, logo fallback, hero branding, and disclosure", () => {
  const directorySource = fs.readFileSync("src/components/directory/ProviderDirectory.astro", "utf8");
  const comparisonSource = fs.readFileSync("src/components/ProviderComparison.astro", "utf8");
  const globalCss = fs.readFileSync("src/styles/global.css", "utf8");
  const brandLogoSource = fs.readFileSync("src/components/BrandLogo.astro", "utf8");
  const heroSource = fs.readFileSync("src/components/ProviderHero.astro", "utf8");
  const providersCss = fs.readFileSync("src/styles/providers.css", "utf8");
  const profileSource = fs.readFileSync("src/pages/providers/[slug].astro", "utf8");

  assert.match(directorySource, /data-compare-menu-toggle/);
  assert.match(directorySource, /data-compare-dropdown/);
  assert.match(directorySource, /is-compact-active/);
  assert.match(comparisonSource, /data-compare-col-remove/);
  assert.match(comparisonSource, /popstate/);
  assert.match(comparisonSource, /split\(","\)/);
  assert.match(globalCss, /\.eyebrow\s*\{[^}]*line-height:\s*1\.35;/s);
  assert.match(globalCss, /\.provider-parent-link:is\(\[aria-current="page"\],\s*\[aria-current="location"\]\)::after\s*\{\s*display:\s*none;\s*\}/);
  assert.match(brandLogoSource, /\/favicon\.svg/);
  assert.match(heroSource, /\.quick-facts-heading[\s\S]*\.eyebrow[\s\S]*var\(--teal-dark\)/);
  assert.match(providersCss, /repeat\(auto-fit,\s*minmax\(min\(100%,\s*16\.5rem\),\s*1fr\)\)/);
  assert.match(profileSource, /Source last checked:/);

  // ANTI-12C unified sticky comparison header assertions
  assert.match(comparisonSource, /data-compare-unified-header/);
  assert.match(comparisonSource, /thead\.className\s*=\s*"sr-only"/);
  assert.match(comparisonSource, /syncHorizontalScroll/);
  assert.match(directorySource, /--compare-sticky-top/);
});

test("Compare checkbox and label sit above stretched card overlay and research-in-progress labels are removed", () => {
  const css = fs.readFileSync("src/styles/providers.css", "utf8");
  const directorySource = fs.readFileSync("src/components/directory/ProviderDirectory.astro", "utf8");
  const howWeResearch = fs.readFileSync("src/pages/how-we-research.astro", "utf8");

  assert.match(css, /\.provider-name-link::after\s*\{[^}]*z-index:\s*1;/s);
  assert.match(css, /\.provider-card\s+\.compare-choice[^{]*\{[^}]*position:\s*relative;\s*z-index:\s*2;/s);
  assert.match(css, /\.compare-choice\s*\{[^}]*cursor:\s*pointer;/s);
  assert.doesNotMatch(directorySource, /\.compare-choice\s*\{/);
  assert.doesNotMatch(directorySource, /\.research-neutral/);
  assert.doesNotMatch(howWeResearch, /Research-in-progress|Research in progress/i);
});
