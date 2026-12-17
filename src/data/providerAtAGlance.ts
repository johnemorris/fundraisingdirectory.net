import type { CanonicalProgram, CanonicalProvider } from "./providerSchema.ts";
import { resolveProgramEconomics } from "./providerSchema.ts";
import { formatProviderLabel } from "./providerLabels.ts";
import { structuredComparisonRecord } from "./providerComparison.ts";
import {
  formatAgeRange,
  formatCurrency,
  formatDuration,
  formatEconomicValue,
  formatGradeRange,
  formatLegalStatus,
  hasVerifiedResearchSources,
} from "./providerPresentation.ts";

export type ProviderChipKind =
  | "financial-benefit"
  | "platform-fee"
  | "processing-fee"
  | "transaction-fee"
  | "upfront-cost"
  | "minimum-order"
  | "timing"
  | "eligibility"
  | "fulfillment"
  | "geographic-availability";

export type ProviderChipIcon =
  | "benefit"
  | "fee"
  | "upfront"
  | "minimum"
  | "timing"
  | "eligibility"
  | "fulfillment"
  | "geography";

export type ProviderChipTone = "teal" | "blue" | "purple" | "warm" | "neutral";

export const AT_A_GLANCE_ICON_PATHS: Record<ProviderChipIcon, readonly string[]> = {
  benefit: ["M3 17l6-6 4 4 7-7", "M14 8h6v6"],
  fee: ["M4 5h16v14l-3-2-3 2-2-2-2 2-3-2-3 2V5Z", "M8 10h8", "M8 14h5"],
  upfront: ["M12 2v20", "M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"],
  minimum: ["M4 7l8-4 8 4-8 4-8-4Z", "M4 12l8 4 8-4", "M4 17l8 4 8-4"],
  timing: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2"],
  eligibility: ["M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3Z", "M9.5 12l1.8 1.8 3.7-3.8"],
  fulfillment: [
    "M3 7h11v9H3V7Z",
    "M14 10h4l3 3v3h-7v-6Z",
    "M7.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
    "M17.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  ],
  geography: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
    "M3.6 9h16.8",
    "M3.6 15h16.8",
    "M12 3a14 14 0 0 1 0 18",
    "M12 3a14 14 0 0 0 0 18",
  ],
};

export interface ProviderAtAGlanceChip {
  kind: ProviderChipKind;
  icon: ProviderChipIcon;
  label: string;
  value: string;
  ariaLabel: string;
  tone: ProviderChipTone;
}

export interface ProviderAtAGlanceRow {
  slot: "primary-financial" | "fees-commitment" | "timing-eligibility";
  label: string;
  value: string;
  missing: boolean;
  ariaLabel: string;
}

type Economics = NonNullable<CanonicalProvider["economics"]>;
type EconomicArrangement = Economics["arrangements"][number];

const MAX_CHIPS_DEFAULT = 3;
const MAX_VARIABLE_DESCRIPTION_LENGTH = 38;
const MAX_CHIP_VALUE_LENGTH = 42;

const BENEFIT_TYPES = new Set<EconomicArrangement["type"]>([
  "product-sale-profit",
  "product-sale-margin",
  "restaurant-give-back",
  "proceeds",
  "revenue-share",
  "fixed-payout",
]);

const BENEFIT_LABELS: Record<string, string> = {
  "product-sale-profit": "Profit",
  "product-sale-margin": "Margin",
  "restaurant-give-back": "Give-back",
  proceeds: "Proceeds",
  "revenue-share": "Revenue share",
  "fixed-payout": "Payout",
};

const FEE_META: Record<
  "platform-fee" | "processing-fee" | "transaction-fee",
  { kind: ProviderChipKind; label: string }
> = {
  "platform-fee": { kind: "platform-fee", label: "Platform fee" },
  "processing-fee": { kind: "processing-fee", label: "Processing fee" },
  "transaction-fee": { kind: "transaction-fee", label: "Transaction fee" },
};

const FULFILLMENT_LABELS: Record<string, string> = {
  "direct-to-supporter": "Direct to supporter",
  "group-distribution": "Group distribution",
  "provider-delivery": "Provider delivery",
  "local-pickup": "Local pickup",
  digital: "Digital",
  "on-site": "On-site",
  varies: "Varies",
};

const makeChip = (
  kind: ProviderChipKind,
  icon: ProviderChipIcon,
  label: string,
  value: string,
  tone: ProviderChipTone,
): ProviderAtAGlanceChip => ({
  kind,
  icon,
  label,
  value,
  ariaLabel: `${label}: ${value}`,
  tone,
});

function formatTieredSummary(arrangement: EconomicArrangement): string | null {
  if (arrangement.value.kind !== "tiered") return null;
  const payouts = arrangement.value.tiers.map((tier) => tier.payout);
  if (payouts.length === 0) return null;

  if (payouts.every((payout) => payout.kind === "percentage")) {
    const percents = payouts.map((payout) => payout.percent);
    const min = Math.min(...percents);
    const max = Math.max(...percents);
    return min === max ? `${min}% (tiered)` : `${min}–${max}% (tiered)`;
  }

  if (payouts.every((payout) => payout.kind === "amount")) {
    const currencies = new Set(payouts.map((payout) => payout.currency));
    if (currencies.size === 1) {
      const currency = payouts[0].currency;
      const amounts = payouts.map((payout) => payout.amount);
      const min = Math.min(...amounts);
      const max = Math.max(...amounts);
      return min === max
        ? `${formatCurrency(min, currency)} (tiered)`
        : `${formatCurrency(min, currency)}–${formatCurrency(max, currency)} (tiered)`;
    }
  }

  return null;
}

function formatConciseArrangementValue(arrangement: EconomicArrangement): string | null {
  let base: string | null = null;

  if (arrangement.value.kind === "tiered") {
    base = formatTieredSummary(arrangement);
  } else if (arrangement.value.kind === "variable") {
    const desc = arrangement.value.description.trim();
    if (desc.length <= MAX_VARIABLE_DESCRIPTION_LENGTH) {
      base = desc;
    }
  } else {
    base = formatEconomicValue(arrangement.value);
  }

  if (!base) return null;

  // Preserve key qualifiers when conditions/caveats apply to a numeric value
  const isWeightedAvg = arrangement.caveats.some((c) => /weighted average/i.test(c));
  const isOptional = arrangement.conditions.some((c) => /\boptional\b/i.test(c))
    || arrangement.caveats.some((c) => /\boptional\b/i.test(c));

  let qualified = base;
  if (isWeightedAvg && !/avg/i.test(qualified)) {
    qualified = `~${qualified} (avg.)`;
  } else if (isOptional && !/optional/i.test(qualified)) {
    qualified = `${qualified} (optional)`;
  }

  return qualified.length <= MAX_CHIP_VALUE_LENGTH ? qualified : null;
}

function collectActiveArrangements(
  provider: CanonicalProvider,
  referenceDate?: string,
): EconomicArrangement[] {
  const seen = new Set<string>();
  const result: EconomicArrangement[] = [];

  for (const program of provider.programs) {
    const econ = resolveProgramEconomics(provider, program, { referenceDate });
    if (!econ || econ.status !== "known") continue;
    for (const arrangement of econ.arrangements) {
      const key = `${arrangement.type}:${JSON.stringify(arrangement.value)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(arrangement);
    }
  }

  return result;
}

function pickFinancialChips(arrangements: EconomicArrangement[]): {
  primaryBenefit: ProviderAtAGlanceChip | null;
  platformFee: ProviderAtAGlanceChip | null;
  processingOrTxFee: ProviderAtAGlanceChip | null;
  upfrontFromEcon: ProviderAtAGlanceChip | null;
  minimumFromEcon: ProviderAtAGlanceChip | null;
} {
  let primaryBenefit: ProviderAtAGlanceChip | null = null;
  let platformFee: ProviderAtAGlanceChip | null = null;
  let processingOrTxFee: ProviderAtAGlanceChip | null = null;
  let upfrontFromEcon: ProviderAtAGlanceChip | null = null;
  let minimumFromEcon: ProviderAtAGlanceChip | null = null;

  for (const arrangement of arrangements) {
    const value = formatConciseArrangementValue(arrangement);
    if (!value) continue;

    if (BENEFIT_TYPES.has(arrangement.type) && !primaryBenefit) {
      primaryBenefit = makeChip(
        "financial-benefit",
        "benefit",
        BENEFIT_LABELS[arrangement.type] ?? "Earnings",
        value,
        "teal",
      );
      continue;
    }

    if (arrangement.type === "platform-fee" && !platformFee) {
      const meta = FEE_META["platform-fee"];
      platformFee = makeChip(meta.kind, "fee", meta.label, value, "blue");
      continue;
    }

    if (
      (arrangement.type === "processing-fee" || arrangement.type === "transaction-fee") &&
      !processingOrTxFee
    ) {
      const meta = FEE_META[arrangement.type];
      processingOrTxFee = makeChip(meta.kind, "fee", meta.label, value, "blue");
      continue;
    }

    if (arrangement.type === "upfront-cost" && !upfrontFromEcon) {
      upfrontFromEcon = makeChip("upfront-cost", "upfront", "Upfront", value, "neutral");
      continue;
    }

    if (
      (arrangement.type === "minimum-order" || arrangement.type === "minimum-sales") &&
      !minimumFromEcon
    ) {
      const label = arrangement.type === "minimum-sales" ? "Min. sales" : "Min. order";
      minimumFromEcon = makeChip("minimum-order", "minimum", label, value, "warm");
    }
  }

  return {
    primaryBenefit,
    platformFee,
    processingOrTxFee,
    upfrontFromEcon,
    minimumFromEcon,
  };
}

function pickTimingChip(programs: CanonicalProgram[]): ProviderAtAGlanceChip | null {
  const candidates: Array<{ label: string; value: string; priority: number }> = [];

  for (const program of programs) {
    if (program.timing.status !== "known") continue;

    const checks: Array<[string, string | null, number]> = [
      ["Payout", formatDuration(program.timing.payout_time), 1],
      ["Funds available", formatDuration(program.timing.funds_available_time), 2],
      [
        "Payouts",
        (program.timing.payout_schedules?.length ?? 0) > 0
          ? formatProviderLabel(program.timing.payout_schedules![0].frequency)
          : null,
        3,
      ],
      ["Setup", formatDuration(program.timing.setup_lead_time), 4],
      ["Delivery", formatDuration(program.timing.fulfillment_time), 5],
      ["Campaign", formatDuration(program.timing.campaign_duration), 6],
    ];

    for (const [label, formatted, priority] of checks) {
      if (formatted && formatted.length <= MAX_CHIP_VALUE_LENGTH) {
        candidates.push({ label, value: formatted, priority });
      }
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  const best = candidates[0];
  return best ? makeChip("timing", "timing", best.label, best.value, "purple") : null;
}

function formatConciseLegalStatus(statuses: CanonicalProgram["requirements"]["legal_status"]): string | null {
  if (statuses.length === 0) return null;
  // Collapse redundant nonprofit + registered-nonprofit pair
  const deduplicated = statuses.filter(
    (status, _, all) => !(status === "registered-nonprofit" && all.includes("nonprofit")),
  );
  const labels = deduplicated.slice(0, 2).map((status) => {
    if (status === "school-or-education") return "Schools & education";
    if (status === "other") return "Approved groups";
    return formatLegalStatus(status);
  });
  const joined = labels.join(" / ");
  return joined.length <= MAX_CHIP_VALUE_LENGTH ? joined : labels[0] ?? null;
}

function pickEligibilityChip(programs: CanonicalProgram[]): ProviderAtAGlanceChip | null {
  for (const program of programs) {
    if (program.requirements.status !== "known") continue;
    const legal = formatConciseLegalStatus(program.requirements.legal_status);
    if (legal) {
      return makeChip("eligibility", "eligibility", "Eligibility", legal, "neutral");
    }
    const grades = formatGradeRange(program.requirements.grade_range);
    if (grades && grades.length <= MAX_CHIP_VALUE_LENGTH) {
      return makeChip("eligibility", "eligibility", "Grades", grades, "neutral");
    }
    const ages = formatAgeRange(program.requirements.age_range);
    if (ages && ages.length <= MAX_CHIP_VALUE_LENGTH) {
      return makeChip("eligibility", "eligibility", "Ages", ages, "neutral");
    }
    if (program.requirements.minimum_group_size) {
      return makeChip(
        "eligibility",
        "eligibility",
        "Group size",
        `${program.requirements.minimum_group_size}+ participants`,
        "neutral",
      );
    }
  }
  return null;
}

function pickMinimumFromRequirements(programs: CanonicalProgram[]): ProviderAtAGlanceChip | null {
  for (const program of programs) {
    if (program.requirements.status !== "known") continue;
    const threshold = program.requirements.minimum_order ?? program.requirements.minimum_sales;
    if (!threshold) continue;
    const label = program.requirements.minimum_order ? "Min. order" : "Min. sales";
    const value =
      threshold.kind === "variable"
        ? threshold.description.trim().length <= MAX_VARIABLE_DESCRIPTION_LENGTH
          ? threshold.description.trim()
          : null
        : formatEconomicValue(threshold);
    if (value && value.length <= MAX_CHIP_VALUE_LENGTH) {
      return makeChip("minimum-order", "minimum", label, value, "warm");
    }
  }
  return null;
}

function pickUpfrontFromPrograms(programs: CanonicalProgram[]): ProviderAtAGlanceChip | null {
  const known = [...new Set(programs.map((p) => p.upfront_cost))].filter(
    (cost) => cost !== "unknown" && cost !== "not-applicable",
  );
  if (known.length === 0) return null;
  if (known.length === 1) {
    const label = known[0] === "none" ? "$0 / none" : formatProviderLabel(known[0]);
    return makeChip("upfront-cost", "upfront", "Upfront", label, "neutral");
  }
  return makeChip("upfront-cost", "upfront", "Upfront", "Varies by program", "neutral");
}

function pickFulfillmentChip(programs: CanonicalProgram[]): ProviderAtAGlanceChip | null {
  const values = [
    ...new Set(
      programs.flatMap((p) =>
        p.fulfillment.filter((item) => item !== "unknown" && item !== "not-applicable"),
      ),
    ),
  ];
  if (values.length === 0) return null;
  const formatted = values
    .slice(0, 2)
    .map((item) => FULFILLMENT_LABELS[item] ?? formatProviderLabel(item))
    .join(" · ");
  if (formatted.length > MAX_CHIP_VALUE_LENGTH) {
    const single = FULFILLMENT_LABELS[values[0]] ?? formatProviderLabel(values[0]);
    return makeChip("fulfillment", "fulfillment", "Fulfillment", single, "neutral");
  }
  return makeChip("fulfillment", "fulfillment", "Fulfillment", formatted, "neutral");
}

function pickGeographyChip(provider: CanonicalProvider): ProviderAtAGlanceChip | null {
  const scopes = provider.geography.scope.map(formatProviderLabel);
  if (scopes.length === 0) return null;
  const value = scopes.slice(0, 2).join(" · ");
  return makeChip("geographic-availability", "geography", "Availability", value, "neutral");
}

export function buildProviderAtAGlanceChips(
  provider: CanonicalProvider,
  options: { referenceDate?: string; maxChips?: number } = {},
): ProviderAtAGlanceChip[] {
  const maxChips = Math.min(options.maxChips ?? MAX_CHIPS_DEFAULT, MAX_CHIPS_DEFAULT);
  if (maxChips <= 0) return [];

  // Do not surface unverified, stale, disputed, or needs-recheck provider claims as verified facts.
  if (!provider.verification || !hasVerifiedResearchSources(provider.verification)) {
    return [];
  }

  const arrangements = collectActiveArrangements(provider, options.referenceDate);
  const {
    primaryBenefit,
    platformFee,
    processingOrTxFee,
    upfrontFromEcon,
    minimumFromEcon,
  } = pickFinancialChips(arrangements);

  const primaryFinancial = primaryBenefit ?? platformFee ?? processingOrTxFee;
  const secondaryFinancial =
    primaryFinancial === primaryBenefit
      ? platformFee ?? processingOrTxFee
      : primaryFinancial === platformFee
        ? processingOrTxFee
        : null;

  const timing = pickTimingChip(provider.programs);
  const eligibility = pickEligibilityChip(provider.programs);
  const upfront = upfrontFromEcon ?? pickUpfrontFromPrograms(provider.programs);
  const minimum = minimumFromEcon ?? pickMinimumFromRequirements(provider.programs);
  const fulfillment = pickFulfillmentChip(provider.programs);
  const geography = pickGeographyChip(provider);

  const candidates = [
    primaryFinancial,
    timing,
    eligibility,
    secondaryFinancial,
    upfront,
    minimum,
    fulfillment,
    geography,
  ].filter((chip): chip is ProviderAtAGlanceChip => chip !== null);

  const selected: ProviderAtAGlanceChip[] = [];
  const seenKinds = new Set<ProviderChipKind>();

  for (const chip of candidates) {
    if (selected.length >= maxChips) break;
    if (seenKinds.has(chip.kind)) continue;
    seenKinds.add(chip.kind);
    selected.push(chip);
  }

  return selected;
}

const PLATFORM_FIRST_METHODS = new Set([
  "crowdfunding",
  "direct-donations",
  "peer-to-peer",
  "pledge-athon",
  "events-activities",
  "auctions",
  "grant-seeking",
]);

function missingRow(
  slot: ProviderAtAGlanceRow["slot"],
  label: string,
  explanation: string,
  value = "Pending verification",
): ProviderAtAGlanceRow {
  return {
    slot,
    label,
    value,
    missing: true,
    ariaLabel: `${label}: ${explanation}`,
  };
}

export function buildProviderAtAGlanceRows(
  provider: CanonicalProvider,
  options: { referenceDate?: string } = {},
): ProviderAtAGlanceRow[] {
  const isVerified =
    Boolean(provider.verification) && hasVerifiedResearchSources(provider.verification);
  const primaryMethod = provider.classification.methods[0] ?? "product-sales";
  const isPlatformMethod = PLATFORM_FIRST_METHODS.has(primaryMethod);

  if (!isVerified) {
    return [
      missingRow(
        "primary-financial",
        isPlatformMethod ? "Platform fee" : "Profit / terms",
        "Not yet verified in current sources",
      ),
      missingRow(
        "fees-commitment",
        isPlatformMethod ? "Processing fee" : "Upfront / min.",
        "Not yet verified in current sources",
      ),
      missingRow(
        "timing-eligibility",
        isPlatformMethod ? "Payout / eligibility" : "Timing / eligibility",
        "Not yet verified in current sources",
      ),
    ];
  }

  const arrangements = collectActiveArrangements(provider, options.referenceDate);
  const {
    primaryBenefit,
    platformFee,
    processingOrTxFee,
    upfrontFromEcon,
    minimumFromEcon,
  } = pickFinancialChips(arrangements);

  const timing = pickTimingChip(provider.programs);
  const eligibility = pickEligibilityChip(provider.programs);
  const upfront = upfrontFromEcon ?? pickUpfrontFromPrograms(provider.programs);
  const minimum = minimumFromEcon ?? pickMinimumFromRequirements(provider.programs);

  const comparisonCells = structuredComparisonRecord(provider).cells;
  const fallbackValue = (key: string) => comparisonCells[key]?.value ?? "Not disclosed";

  // Slot 1: Primary Financial (Benefit for product/sales/give-back; Platform fee for platforms)
  const slot1Chip = isPlatformMethod
    ? platformFee ?? primaryBenefit ?? processingOrTxFee
    : primaryBenefit ?? platformFee ?? processingOrTxFee;

  const row1: ProviderAtAGlanceRow = slot1Chip
    ? {
        slot: "primary-financial",
        label: slot1Chip.label,
        value: slot1Chip.value,
        missing: false,
        ariaLabel: slot1Chip.ariaLabel,
      }
    : missingRow(
        "primary-financial",
        isPlatformMethod ? "Platform fee" : "Profit / terms",
        "Not established in verified sources",
        fallbackValue(isPlatformMethod ? "platform-fee" : "proceeds-profit"),
      );

  // Slot 2: Secondary Fee or Minimum / Upfront Commitment
  const secondaryFee =
    slot1Chip?.kind !== "processing-fee" && slot1Chip?.kind !== "transaction-fee"
      ? processingOrTxFee
      : null;
  const slot2Chip = isPlatformMethod
    ? secondaryFee ?? upfront ?? minimum
    : minimum ?? upfront ?? secondaryFee;

  const row2: ProviderAtAGlanceRow = slot2Chip
    ? {
        slot: "fees-commitment",
        label: slot2Chip.label,
        value: slot2Chip.value,
        missing: false,
        ariaLabel: slot2Chip.ariaLabel,
      }
    : missingRow(
        "fees-commitment",
        isPlatformMethod ? "Processing / upfront" : "Upfront / minimum",
        "Not established in verified sources",
        fallbackValue(isPlatformMethod ? "processing-fee" : "upfront-cost"),
      );

  // Slot 3: Timing or Eligibility
  const slot3Chip = timing ?? eligibility;
  const row3: ProviderAtAGlanceRow = slot3Chip
    ? {
        slot: "timing-eligibility",
        label: slot3Chip.label,
        value: slot3Chip.value,
        missing: false,
        ariaLabel: slot3Chip.ariaLabel,
      }
    : missingRow(
        "timing-eligibility",
        isPlatformMethod ? "Payout / eligibility" : "Timing / eligibility",
        "Not established in verified sources",
        fallbackValue("payout-timing"),
      );

  return [row1, row2, row3];
}
