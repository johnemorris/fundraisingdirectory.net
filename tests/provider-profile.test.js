import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { load } from "js-yaml";
import {
  buildHybridEssentialFacts,
  deriveProcessSteps,
  formatDuration,
  formatEconomicArrangement,
  formatEconomicValue,
  formatAgeRange,
  formatGradeRange,
  formatLegalStatus,
  formatPayoutSchedule,
  formatProviderDate,
  hasVerifiedResearchSources,
  RESEARCH_STATE_COPY,
  resolveProgramPresentation,
} from "../src/data/providerPresentation.ts";
import { providerSchema } from "../src/data/providerSchema.ts";

const loadProvider = async (slug) => providerSchema.parse(load(await readFile(`src/content/providers/${slug}.yaml`, "utf8")));

test("economics formatter preserves amounts, ranges, quantities, tiers, basis, and caveats", () => {
  assert.equal(formatEconomicValue({ kind: "amount", amount: 150, currency: "USD" }), "$150");
  assert.equal(formatEconomicValue({ kind: "amount-range", minimum: 10, maximum: 25, currency: "USD" }), "$10–$25");
  assert.equal(formatEconomicValue({ kind: "percentage", percent: 2.9 }), "2.9%");
  assert.equal(formatEconomicValue({ kind: "percentage-range", minimum: 25, maximum: 50 }), "25–50%");
  assert.equal(formatEconomicValue({ kind: "quantity", amount: 1, unit: "cases" }), "1 case");
  assert.equal(formatEconomicValue({ kind: "quantity-range", minimum: 8, maximum: 12, unit: "cases" }), "8–12 cases");
  assert.equal(formatEconomicValue({ kind: "variable", description: "Up to 50% profit" }), "Up to 50% profit");
  assert.equal(formatEconomicValue({
    kind: "tiered",
    tiers: [
      { threshold: "Fewer than 200 cases", payout: { kind: "percentage", percent: 40 } },
      { threshold: "More than 200 cases", payout: { kind: "percentage", percent: 50 } },
    ],
  }), "Fewer than 200 cases: 40%; More than 200 cases: 50%");

  const formatted = formatEconomicArrangement({
    type: "minimum-sales",
    value: { kind: "amount", amount: 150, currency: "USD" },
    basis: "Total qualifying event sales",
    conditions: ["Minimum must be met"],
    caveats: ["Qualifying sales only"],
  });
  assert.equal(formatted.value, "$150 minimum sales");
  assert.equal(formatted.basis, "Total qualifying event sales");
  assert.deepEqual(formatted.conditions, ["Minimum must be met"]);
  assert.deepEqual(formatted.caveats, ["Qualifying sales only"]);
});

test("duration formatter distinguishes exact, bounds, typical, business days, and open-ended timing", () => {
  assert.equal(formatDuration({ exact: { value: 3, unit: "minutes" } }), "3 minutes");
  assert.equal(formatDuration({ exact: { value: 4, unit: "hours" } }), "4 hours");
  assert.equal(formatDuration({ exact: { value: 1, unit: "days" } }), "1 day");
  assert.equal(formatDuration({ minimum: { value: 3, unit: "calendar-days" } }), "At least 3 calendar days");
  assert.equal(formatDuration({ maximum: { value: 2, unit: "business-days" } }), "Up to 2 business days");
  assert.equal(formatDuration({ typical: { value: 2, unit: "weeks" } }), "Typically 2 weeks");
  assert.equal(formatDuration({ maximum: { value: 4, unit: "months" } }), "Up to 4 months");
  assert.equal(formatDuration({ minimum: { value: 30, unit: "days" }, maximum: { value: 45, unit: "days" } }), "30–45 days");
  assert.equal(formatDuration({ open_ended: true }), "Ongoing / open-ended");
  assert.equal(formatDuration(null), null);
  assert.equal(formatPayoutSchedule({ frequency: "monthly", delivery_method: "direct-deposit", anchor: "First Monday", conditions: [], caveats: [] }), "Monthly by direct deposit (First Monday)");
});

test("requirement formatter presents legal status and age or grade bounds without inventing eligibility", () => {
  assert.equal(formatLegalStatus("501c3"), "501(c)(3)");
  assert.equal(formatLegalStatus("school-or-education"), "School or educational organization");
  assert.equal(formatAgeRange({ minimum: 13, maximum: 18 }), "Ages 13–18");
  assert.equal(formatAgeRange({ minimum: 18 }), "Age 18+");
  assert.equal(formatGradeRange({ minimum: "pre-k", maximum: "12" }), "Pre-K–Grade 12");
});

test("missing-data copy keeps every canonical research state distinct", () => {
  assert.deepEqual(RESEARCH_STATE_COPY, {
    "researched-unknown": "Not published by provider",
    "not-researched": "Not yet researched",
    "not-applicable": "Not applicable",
  });
  assert.doesNotMatch(Object.values(RESEARCH_STATE_COPY).join(" "), /\$0|free|no requirement/i);
});

test("provider-level economics are inherited without duplicating canonical data", async () => {
  const zeffy = await loadProvider("zeffy");
  const presentation = resolveProgramPresentation(zeffy, zeffy.programs[0]);
  assert.equal(presentation.economicsInherited, true);
  assert.equal(presentation.economics, zeffy.economics);
  assert.ok(presentation.economicsRows.some((row) => row.value === "0% platform fee"));
  assert.equal(zeffy.programs[0].economics, undefined);
});

test("multi-program presentation retains meaningful program differences", async () => {
  const [krispyKreme, donorsChoose, raiseRight] = await Promise.all([
    loadProvider("krispy-kreme-fundraising"),
    loadProvider("donorschoose"),
    loadProvider("raiseright"),
  ]);

  assert.deepEqual(krispyKreme.programs.map((program) => program.inventory_model), ["preorder", "upfront-inventory", "no-inventory"]);
  assert.deepEqual(donorsChoose.programs.map((program) => program.timing.campaign_duration?.open_ended ?? false), [false, true]);
  assert.deepEqual(raiseRight.programs.map((program) => resolveProgramPresentation(raiseRight, program).programUrl), raiseRight.programs.map((program) => program.url));
  assert.equal(raiseRight.programs[0].timing.payout_schedules.length, 3);
  assert.equal(raiseRight.programs[0].timing.payout_time, null);
});

test("profile templates render direct program URLs and prefer canonical source titles", async () => {
  const [page, card, hybrid] = await Promise.all([
    readFile("src/pages/providers/[slug].astro", "utf8"),
    readFile("src/components/ProviderProgramCard.astro", "utf8"),
    readFile("src/components/ProviderHybridProfile.astro", "utf8"),
  ]);
  assert.match(card, /href=\{presentation\.programUrl\}/);
  assert.match(card, />View program/);
  assert.match(page, /source\.title \?\? formatProviderLabel\(source\.type\)/);
  assert.match(hybrid, /source\.title \?\? formatProviderLabel\(source\.type\)/);
  assert.match(hybrid, /href=\{presentation\.programUrl\}/);
  assert.match(hybrid, /View program/);
});

test("opt-in hybrid profile presentation uses canonical data and isolates other providers", async () => {
  const [bricks, squareOne, morris, zeffy] = await Promise.all([
    loadProvider("bricks-r-us"),
    loadProvider("square-1-art"),
    loadProvider("morris-press-cookbooks"),
    loadProvider("zeffy"),
  ]);

  assert.equal(bricks.editorial.profile_layout, "hybrid");
  assert.equal(bricks.content.process_steps?.length, 3);
  assert.equal(squareOne.editorial.profile_layout, "hybrid");
  assert.equal(morris.editorial.profile_layout, "hybrid");
  assert.equal(zeffy.editorial.profile_layout, undefined);

  const steps = deriveProcessSteps(bricks.content);
  assert.equal(steps.length, 3);
  assert.equal(steps[0].title, bricks.content.process_steps[0].title);

  const fallbackSteps = deriveProcessSteps({ ...squareOne.content, process_steps: undefined });
  assert.ok(fallbackSteps.length >= 1 && fallbackSteps.length <= 3);

  const primaryPresentation = resolveProgramPresentation(bricks, bricks.programs[0], { includeExpired: true });
  const essentials = buildHybridEssentialFacts(bricks, primaryPresentation);
  assert.equal(essentials.length, 4);
  assert.ok(essentials.some((fact) => fact.value.includes("$25") || fact.value.includes("10")));

  // Visitor-facing copy stays free of pilot/internal commentary while expanded details retain full discrepancy
  const primaryCopy = [
    bricks.content.summary,
    bricks.content.how_it_works,
    ...bricks.content.best_for,
    ...bricks.content.considerations,
    bricks.geography.notes ?? "",
    bricks.identity.contact?.notes ?? "",
  ].join("\n");
  assert.doesNotMatch(primaryCopy, /North Carolina|local pilot|Dec 13|submission/i);
  assert.ok(
    bricks.content.considerations.includes(
      "No minimum order is required. A $25 small-order fee may apply to orders of 10 or fewer bricks. Confirm the exact threshold with Bricks R Us.",
    ),
  );
  assert.match(bricks.programs[0].requirements.other_restrictions.join(" "), /10 bricks or fewer.*fewer than 10 bricks/i);

  const [page, hybrid] = await Promise.all([
    readFile("src/pages/providers/[slug].astro", "utf8"),
    readFile("src/components/ProviderHybridProfile.astro", "utf8"),
  ]);
  assert.match(page, /editorial\.profile_layout === "hybrid"/);
  assert.doesNotMatch(page, /bricks-r-us/i);
  assert.doesNotMatch(hybrid, /bricks-r-us|Bricks R Us/i);
  assert.match(hybrid, /<ProviderVisual/);
  assert.match(hybrid, /<details class="hybrid-disclosure"/);
});

test("research verification status is independent of logo availability and omits insufficient badges", async () => {
  const [beacon, tomPollard, bricks] = await Promise.all([
    loadProvider("beacon-design"),
    loadProvider("tom-pollard-designs"),
    loadProvider("bricks-r-us"),
  ]);

  assert.equal(beacon.identity.logo, null);
  assert.equal(tomPollard.identity.logo, null);
  assert.equal(hasVerifiedResearchSources(beacon.verification), true);
  assert.equal(hasVerifiedResearchSources(tomPollard.verification), true);
  assert.equal(hasVerifiedResearchSources(bricks.verification), true);

  // Insufficient verification omits the badge rather than falsely claiming verification
  assert.equal(hasVerifiedResearchSources({ ...beacon.verification, level: "unverified" }), false);
  assert.equal(hasVerifiedResearchSources({ ...beacon.verification, review_status: "stale" }), false);
  assert.equal(hasVerifiedResearchSources({ ...bricks.verification, sources: [] }), false);

  const [directorySource, cardSource] = await Promise.all([
    readFile("src/components/directory/ProviderDirectory.astro", "utf8"),
    readFile("src/components/ProviderCard.astro", "utf8"),
  ]);
  assert.doesNotMatch(directorySource, /Research in progress/);
  assert.doesNotMatch(cardSource, /Research in progress/);
  assert.match(cardSource, /hasVerifiedResearchSources/);
});

test("shared provider cards use CSS Grid subgrid alignment globally without directory-index flex override", async () => {
  const [css, directorySource] = await Promise.all([
    readFile("src/styles/providers.css", "utf8"),
    readFile("src/components/directory/ProviderDirectory.astro", "utf8"),
  ]);
  assert.match(css, /grid-template-rows:\s*subgrid/);
  assert.match(css, /\.provider-card\[hidden\]\s*\{\s*display:\s*none;/);
  assert.doesNotMatch(directorySource, /\.directory-index \.provider-card\)\s*\{\s*display:\s*flex;\s*grid-row:\s*auto;/);
});
