import type { CanonicalProgram, CanonicalProvider } from "./providerSchema.ts";
import { resolveProgramEconomics } from "./providerSchema.ts";
import {
  formatAgeRange,
  formatDuration,
  formatEconomicArrangement,
  formatEconomicValue,
  formatGradeRange,
  formatLegalStatus,
  formatPayoutSchedule,
  hasVerifiedResearchSources,
  RESEARCH_STATE_COPY,
} from "./providerPresentation.ts";
import { formatProviderLabel } from "./providerLabels.ts";

export const COMPARISON_FIELDS = [
  "Approaches",
  "Availability",
  "Platform fees",
  "Processing / transaction fees",
  "Proceeds / profit model",
  "Upfront terms / minimums",
  "Eligibility",
  "Setup / payout",
  "Last verified",
  "Sources",
] as const;

export function comparisonRecord(provider: CanonicalProvider) {
  const financial = (types: string[]) =>
    provider.programs.map((program) => {
      const economics = resolveProgramEconomics(provider, program, { includeExpired: true });
      const terms =
        economics?.status === "known"
          ? economics.arrangements
              .filter((term) => types.includes(term.type))
              .map((term) => {
                const row = formatEconomicArrangement(term);
                return [row.label + ": " + row.value, row.basis, ...row.conditions, ...row.caveats]
                  .filter(Boolean)
                  .join(". ");
              })
          : [];
      return `${program.name}: ${
        terms.length
          ? terms.join("; ")
          : economics && economics.status !== "known"
            ? RESEARCH_STATE_COPY[economics.status]
            : "No separate term established; see profile"
      }`;
    });
  return {
    slug: provider.identity.slug,
    name: provider.identity.name,
    href: `/providers/${provider.identity.slug}/`,
    fields: [
      [provider.classification.methods.map(formatProviderLabel).join(" · ")],
      [provider.geography.scope.map(formatProviderLabel).join(" · "), provider.geography.notes].filter(Boolean),
      financial(["platform-fee"]),
      financial(["processing-fee", "transaction-fee"]),
      financial([
        "product-sale-profit",
        "product-sale-margin",
        "restaurant-give-back",
        "proceeds",
        "revenue-share",
        "fixed-payout",
      ]),
      financial(["upfront-cost", "minimum-order", "minimum-sales"]),
      provider.programs.map(
        (program) =>
          `${program.name}: ${
            program.requirements.editorial_summary ??
            (program.requirements.status !== "known"
              ? RESEARCH_STATE_COPY[program.requirements.status]
              : "See program requirements in profile")
          }`,
      ),
      provider.programs.map(
        (program) =>
          `${program.name}: Setup ${formatDuration(program.timing.setup_lead_time) ?? "not established"}; payout ${
            formatDuration(program.timing.payout_time) ?? "see profile for schedule and conditions"
          }`,
      ),
      [provider.status.last_verified_at],
      provider.verification.sources.map(
        (source) => `${source.title ?? "Provider source"} — checked ${source.checked_at}: ${source.url}`,
      ),
    ],
  };
}

export type ComparisonCellState = "known" | "unavailable" | "not-applicable";

export interface ComparisonCell {
  value: string;
  qualifier?: string;
  bullets?: string[];
  links?: Array<{ label: string; href: string; date?: string }>;
  state: ComparisonCellState;
  emphasis?: "numeric" | "normal";
}

export interface ComparisonRowDef {
  key: string;
  label: string;
}

export interface ComparisonSectionDef {
  id: string;
  title: string;
  defaultOpen: boolean;
  rows: readonly ComparisonRowDef[];
}

export const COMPARISON_SECTIONS: readonly ComparisonSectionDef[] = [
  {
    id: "pricing",
    title: "Pricing and financial terms",
    defaultOpen: true,
    rows: [
      { key: "platform-fee", label: "Platform fee" },
      { key: "processing-fee", label: "Processing / transaction fee" },
      { key: "proceeds-profit", label: "Proceeds / profit model" },
      { key: "upfront-cost", label: "Upfront cost" },
      { key: "minimum-commitment", label: "Minimum order / sales" },
    ],
  },
  {
    id: "timing",
    title: "Timing and operations",
    defaultOpen: true,
    rows: [
      { key: "setup-lead-time", label: "Setup / lead time" },
      { key: "payout-timing", label: "Payout timing" },
      { key: "fulfillment-time", label: "Fulfillment / delivery time" },
      { key: "fulfillment-method", label: "Fulfillment method" },
      { key: "channels", label: "Channels" },
    ],
  },
  {
    id: "eligibility",
    title: "Eligibility and requirements",
    defaultOpen: true,
    rows: [
      { key: "legal-status", label: "Eligible organizations" },
      { key: "age-grade", label: "Age / grade range" },
      { key: "group-size", label: "Minimum group size" },
      { key: "geography", label: "Geographic availability" },
    ],
  },
  {
    id: "methods",
    title: "Fundraising methods",
    defaultOpen: false,
    rows: [
      { key: "approaches", label: "Fundraising methods" },
      { key: "products-services", label: "Products / services" },
      { key: "program-count", label: "Documented programs" },
    ],
  },
  {
    id: "program-details",
    title: "Detailed program information",
    defaultOpen: false,
    rows: [
      { key: "program-summary", label: "Program summary" },
      { key: "online-ordering", label: "Online ordering" },
      { key: "inventory-model", label: "Inventory model" },
    ],
  },
  {
    id: "restrictions",
    title: "Restrictions and exceptions",
    defaultOpen: false,
    rows: [
      { key: "financial-conditions", label: "Financial conditions & caveats" },
      { key: "participation-restrictions", label: "Participation restrictions" },
    ],
  },
  {
    id: "sources",
    title: "Sources and verification",
    defaultOpen: false,
    rows: [
      { key: "verification-status", label: "Verification status" },
      { key: "last-verified", label: "Last verified" },
      { key: "sources", label: "Reviewed sources" },
    ],
  },
];

const PLATFORM_FEE_METHODS = new Set([
  "crowdfunding",
  "direct-donations",
  "peer-to-peer",
  "pledge-athon",
  "events-activities",
  "auctions",
  "grant-seeking",
]);

const PRODUCT_OR_SALES_METHODS = new Set([
  "product-sales",
  "restaurant-business-partnerships",
  "everyday-passive-fundraising",
  "collection-reuse-fundraising",
  "in-kind-resource-fundraising",
]);

const unavailableCell = (qualifier?: string): ComparisonCell => ({
  value: "Unavailable",
  qualifier,
  state: "unavailable",
});

const notApplicableCell = (qualifier?: string): ComparisonCell => ({
  value: "Not applicable",
  qualifier,
  state: "not-applicable",
});

function summarizeArrangements(
  provider: CanonicalProvider,
  types: readonly string[],
  options: {
    applicableIfMissing?: boolean;
    notApplicableReason?: string;
    numeric?: boolean;
  } = {},
): ComparisonCell {
  const entries: Array<{ programName: string; value: string; qualifier?: string }> = [];
  let sawKnown = false;
  let sawNotApplicable = false;

  for (const program of provider.programs) {
    const economics = resolveProgramEconomics(provider, program, { includeExpired: true });
    if (!economics) continue;
    if (economics.status === "not-applicable") {
      sawNotApplicable = true;
      continue;
    }
    if (economics.status !== "known") continue;
    sawKnown = true;

    const matching = economics.arrangements.filter((item) => types.includes(item.type));
    for (const item of matching) {
      const formatted = formatEconomicValue(item.value);
      const qualifiers = [item.basis, ...item.conditions, ...item.caveats].filter(Boolean);
      entries.push({
        programName: program.name,
        value: formatted,
        qualifier: qualifiers[0],
      });
    }
  }

  if (entries.length === 0) {
    if (sawNotApplicable && !sawKnown) {
      return notApplicableCell();
    }
    if (sawKnown && options.applicableIfMissing === false) {
      return notApplicableCell(options.notApplicableReason);
    }
    return unavailableCell();
  }

  if (entries.length === 1) {
    return {
      value: entries[0].value,
      qualifier: entries[0].qualifier,
      state: "known",
      emphasis: options.numeric ? "numeric" : "normal",
    };
  }

  const uniqueValues = [...new Set(entries.map((e) => e.value))];
  return {
    value: uniqueValues.length === 1 ? uniqueValues[0] : `${uniqueValues[0]} (varies)`,
    bullets: entries.map((e) =>
      e.qualifier ? `${e.programName}: ${e.value} (${e.qualifier})` : `${e.programName}: ${e.value}`,
    ),
    state: "known",
    emphasis: options.numeric && uniqueValues.length === 1 ? "numeric" : "normal",
  };
}

function summarizeUpfront(provider: CanonicalProvider): ComparisonCell {
  const fromEcon = summarizeArrangements(provider, ["upfront-cost"], {
    applicableIfMissing: true,
    numeric: true,
  });
  if (fromEcon.state === "known") return fromEcon;

  const knownCosts = [...new Set(provider.programs.map((p) => p.upfront_cost))].filter(
    (c) => c !== "unknown",
  );
  if (knownCosts.length === 0) return unavailableCell();
  if (knownCosts.every((c) => c === "not-applicable")) return notApplicableCell();

  const nonNa = knownCosts.filter((c) => c !== "not-applicable");
  if (nonNa.length === 1) {
    const val = nonNa[0] === "none" ? "$0 / none" : formatProviderLabel(nonNa[0]);
    return { value: val, state: "known", emphasis: nonNa[0] === "none" ? "numeric" : "normal" };
  }
  return {
    value: "Varies by program",
    bullets: provider.programs.map((p) => `${p.name}: ${formatProviderLabel(p.upfront_cost)}`),
    state: "known",
  };
}

function summarizeMinimum(provider: CanonicalProvider): ComparisonCell {
  const fromEcon = summarizeArrangements(provider, ["minimum-order", "minimum-sales"], {
    applicableIfMissing: true,
    numeric: true,
  });
  if (fromEcon.state === "known") return fromEcon;

  const reqThresholds: string[] = [];
  let sawKnown = false;
  let sawNotApplicable = false;

  for (const program of provider.programs) {
    if (program.requirements.status === "not-applicable") {
      sawNotApplicable = true;
      continue;
    }
    if (program.requirements.status !== "known") continue;
    sawKnown = true;
    if (program.requirements.minimum_order) {
      reqThresholds.push(`${program.name}: ${formatEconomicValue(program.requirements.minimum_order)} min. order`);
    }
    if (program.requirements.minimum_sales) {
      reqThresholds.push(`${program.name}: ${formatEconomicValue(program.requirements.minimum_sales)} min. sales`);
    }
  }

  if (reqThresholds.length > 0) {
    return {
      value: reqThresholds.length === 1 ? reqThresholds[0].split(": ")[1] : "See program minimums",
      bullets: reqThresholds.length > 1 ? reqThresholds : undefined,
      state: "known",
      emphasis: reqThresholds.length === 1 ? "numeric" : "normal",
    };
  }

  if (sawNotApplicable && !sawKnown) return notApplicableCell();
  const isPlatformOnly = provider.classification.methods.every((m) => PLATFORM_FEE_METHODS.has(m));
  if (isPlatformOnly && sawKnown) return notApplicableCell("No minimum order published");
  return unavailableCell();
}

function summarizeTimingField(
  provider: CanonicalProvider,
  picker: (program: CanonicalProgram) => string | null,
  options: { allowNotApplicable?: boolean } = {},
): ComparisonCell {
  const values: string[] = [];
  let sawKnown = false;
  let sawNotApplicable = false;

  for (const program of provider.programs) {
    if (program.timing.status === "not-applicable") {
      sawNotApplicable = true;
      continue;
    }
    if (program.timing.status !== "known") continue;
    sawKnown = true;
    const formatted = picker(program);
    if (formatted) values.push(formatted);
  }

  if (values.length > 0) {
    const unique = [...new Set(values)];
    return {
      value: unique.length === 1 ? unique[0] : unique[0],
      bullets: unique.length > 1 ? unique : undefined,
      state: "known",
      emphasis: "numeric",
    };
  }

  if (sawNotApplicable && !sawKnown) return notApplicableCell();
  if (options.allowNotApplicable && sawKnown) return notApplicableCell();
  return unavailableCell();
}

export interface StructuredComparisonRecord {
  slug: string;
  name: string;
  href: string;
  cells: Record<string, ComparisonCell>;
}

export function structuredComparisonRecord(provider: CanonicalProvider): StructuredComparisonRecord {
  const methods = provider.classification.methods;
  const usesPlatformFee = methods.some((m) => PLATFORM_FEE_METHODS.has(m));
  const usesProductOrSales = methods.some((m) => PRODUCT_OR_SALES_METHODS.has(m));
  const isVerified = hasVerifiedResearchSources(provider.verification);

  // Pricing & Financial Terms
  const platformFee = summarizeArrangements(provider, ["platform-fee"], {
    applicableIfMissing: usesPlatformFee,
    notApplicableReason: "Not a platform-fee model",
    numeric: true,
  });
  const processingFee = summarizeArrangements(provider, ["processing-fee", "transaction-fee"], {
    applicableIfMissing: usesPlatformFee,
    notApplicableReason: "No separate processing fee documented",
    numeric: true,
  });
  const proceedsProfit = summarizeArrangements(
    provider,
    [
      "product-sale-profit",
      "product-sale-margin",
      "restaurant-give-back",
      "proceeds",
      "revenue-share",
      "fixed-payout",
    ],
    {
      applicableIfMissing: usesProductOrSales,
      notApplicableReason: "Donation-based; no product profit split",
      numeric: true,
    },
  );
  const upfrontCost = summarizeUpfront(provider);
  const minimumCommitment = summarizeMinimum(provider);

  // Timing & Operations
  const setupLeadTime = summarizeTimingField(provider, (p) => formatDuration(p.timing.setup_lead_time));
  const payoutTiming = summarizeTimingField(provider, (p) => {
    const direct = formatDuration(p.timing.payout_time) ?? formatDuration(p.timing.funds_available_time);
    if (direct) return direct;
    if ((p.timing.payout_schedules?.length ?? 0) > 0) {
      return formatPayoutSchedule(p.timing.payout_schedules[0]);
    }
    return null;
  });
  const fulfillmentTime = summarizeTimingField(
    provider,
    (p) => formatDuration(p.timing.fulfillment_time),
    { allowNotApplicable: !usesProductOrSales },
  );

  const fulfillmentValues = [
    ...new Set(
      provider.programs.flatMap((p) => p.fulfillment.filter((f) => f !== "unknown")),
    ),
  ];
  const fulfillmentMethod: ComparisonCell =
    fulfillmentValues.length === 0
      ? unavailableCell()
      : fulfillmentValues.every((f) => f === "not-applicable")
        ? notApplicableCell()
        : {
            value: fulfillmentValues
              .filter((f) => f !== "not-applicable")
              .map(formatProviderLabel)
              .join(" · "),
            state: "known",
          };

  const channels: ComparisonCell = {
    value: [...new Set(provider.programs.flatMap((p) => p.channels))]
      .map(formatProviderLabel)
      .join(" · "),
    state: "known",
  };

  // Eligibility & Requirements
  const legalStatuses = [
    ...new Set(
      provider.programs.flatMap((p) =>
        p.requirements.status === "known" ? p.requirements.legal_status : [],
      ),
    ),
  ];
  const legalStatusCell: ComparisonCell =
    legalStatuses.length > 0
      ? { value: legalStatuses.map(formatLegalStatus).join(", "), state: "known" }
      : {
          value: provider.classification.organizations.map(formatProviderLabel).join(" · "),
          qualifier: "Supported organizer types; confirm legal-status rules",
          state: "known",
        };

  const ageGradeValues = provider.programs
    .filter((p) => p.requirements.status === "known")
    .flatMap((p) => [
      formatGradeRange(p.requirements.grade_range),
      formatAgeRange(p.requirements.age_range),
    ])
    .filter((v): v is string => Boolean(v));
  const ageGradeCell: ComparisonCell =
    ageGradeValues.length > 0
      ? { value: [...new Set(ageGradeValues)].join(" · "), state: "known" }
      : notApplicableCell("No age or grade restriction documented");

  const groupSizes = provider.programs
    .filter((p) => p.requirements.status === "known" && p.requirements.minimum_group_size !== null)
    .map((p) => `${p.requirements.minimum_group_size}+ participants`);
  const groupSizeCell: ComparisonCell =
    groupSizes.length > 0
      ? { value: [...new Set(groupSizes)].join(" · "), state: "known", emphasis: "numeric" }
      : notApplicableCell("No minimum group size documented");

  const geographyCell: ComparisonCell = {
    value: provider.geography.scope.map(formatProviderLabel).join(" · "),
    qualifier: provider.geography.notes ?? undefined,
    state: "known",
  };

  // Methods
  const approachesCell: ComparisonCell = {
    value: provider.classification.methods.map(formatProviderLabel).join(" · "),
    state: "known",
  };
  const productsServicesCell: ComparisonCell =
    provider.classification.products_services.length > 0
      ? {
          value: provider.classification.products_services.map(formatProviderLabel).join(" · "),
          state: "known",
        }
      : notApplicableCell();
  const programCountCell: ComparisonCell = {
    value: `${provider.programs.length} ${provider.programs.length === 1 ? "program" : "programs"}`,
    bullets: provider.programs.map((p) => p.name),
    state: "known",
  };

  // Program Details
  const programSummaryCell: ComparisonCell = {
    value: provider.content.summary,
    bullets:
      provider.programs.length > 1
        ? provider.programs.map((p) => `${p.name}: ${p.summary}`)
        : undefined,
    state: "known",
  };

  const onlineValues = [
    ...new Set(
      provider.programs
        .map((p) => p.online_ordering)
        .filter((v): v is boolean => v !== null),
    ),
  ];
  const onlineOrderingCell: ComparisonCell =
    onlineValues.length === 0
      ? unavailableCell()
      : onlineValues.length === 2
        ? { value: "Varies by program", state: "known" }
        : { value: onlineValues[0] ? "Available" : "Not available", state: "known" };

  const inventoryValues = [
    ...new Set(provider.programs.map((p) => p.inventory_model).filter((v) => v !== "unknown")),
  ];
  const inventoryCell: ComparisonCell =
    inventoryValues.length === 0
      ? unavailableCell()
      : inventoryValues.every((v) => v === "not-applicable")
        ? notApplicableCell()
        : {
            value: inventoryValues
              .filter((v) => v !== "not-applicable")
              .map(formatProviderLabel)
              .join(" · "),
            state: "known",
          };

  // Restrictions & Exceptions
  const finConditions = [
    ...new Set(
      provider.programs.flatMap((p) => {
        const econ = resolveProgramEconomics(provider, p, { includeExpired: true });
        if (!econ || econ.status !== "known") return [];
        return econ.arrangements.flatMap((a) => [...a.conditions, ...a.caveats]);
      }),
    ),
  ];
  const financialConditionsCell: ComparisonCell =
    finConditions.length > 0
      ? { value: `${finConditions.length} documented condition(s)`, bullets: finConditions.slice(0, 4), state: "known" }
      : notApplicableCell("No special conditions documented");

  const partRestrictions = [
    ...new Set(
      provider.programs.flatMap((p) =>
        p.requirements.status === "known"
          ? [...p.requirements.participation_requirements, ...p.requirements.other_restrictions]
          : [],
      ),
    ),
  ];
  const participationRestrictionsCell: ComparisonCell =
    partRestrictions.length > 0
      ? {
          value: `${partRestrictions.length} documented requirement(s)`,
          bullets: partRestrictions.slice(0, 4),
          state: "known",
        }
      : notApplicableCell("No additional restrictions documented");

  // Sources & Verification
  const verificationStatusCell: ComparisonCell = {
    value: isVerified
      ? `Verified (${formatProviderLabel(provider.verification.review_status)})`
      : `${formatProviderLabel(provider.verification.level)} (${formatProviderLabel(provider.verification.review_status)})`,
    state: "known",
  };
  const lastVerifiedCell: ComparisonCell = {
    value: provider.status.last_verified_at,
    state: "known",
  };
  const sourcesCell: ComparisonCell = {
    value: `${provider.verification.sources.length} source${provider.verification.sources.length === 1 ? "" : "s"}`,
    links: provider.verification.sources.map((source) => ({
      label: source.title ?? "Provider source",
      href: source.url,
      date: source.checked_at,
    })),
    state: "known",
  };

  return {
    slug: provider.identity.slug,
    name: provider.identity.name,
    href: `/providers/${provider.identity.slug}/`,
    cells: {
      "platform-fee": platformFee,
      "processing-fee": processingFee,
      "proceeds-profit": proceedsProfit,
      "upfront-cost": upfrontCost,
      "minimum-commitment": minimumCommitment,
      "setup-lead-time": setupLeadTime,
      "payout-timing": payoutTiming,
      "fulfillment-time": fulfillmentTime,
      "fulfillment-method": fulfillmentMethod,
      channels,
      "legal-status": legalStatusCell,
      "age-grade": ageGradeCell,
      "group-size": groupSizeCell,
      geography: geographyCell,
      approaches: approachesCell,
      "products-services": productsServicesCell,
      "program-count": programCountCell,
      "program-summary": programSummaryCell,
      "online-ordering": onlineOrderingCell,
      "inventory-model": inventoryCell,
      "financial-conditions": financialConditionsCell,
      "participation-restrictions": participationRestrictionsCell,
      "verification-status": verificationStatusCell,
      "last-verified": lastVerifiedCell,
      sources: sourcesCell,
    },
  };
}

export interface ProviderComparisonGapEntry {
  slug: string;
  name: string;
  methods: string[];
  verificationLevel: string;
  reviewStatus: string;
  lastVerifiedAt: string;
  missingAttributes: Array<{ key: string; label: string; section: string }>;
}

export function collectProviderComparisonDataGaps(
  providers: CanonicalProvider[],
): ProviderComparisonGapEntry[] {
  const rowLookup = new Map<string, { label: string; section: string }>();
  for (const section of COMPARISON_SECTIONS) {
    for (const row of section.rows) {
      rowLookup.set(row.key, { label: row.label, section: section.title });
    }
  }

  const gaps: ProviderComparisonGapEntry[] = [];
  for (const provider of providers) {
    if (provider.meta.deleted || provider.status.lifecycle !== "active") continue;
    const record = structuredComparisonRecord(provider);
    const missingAttributes = Object.entries(record.cells)
      .filter(([, cell]) => cell.state === "unavailable")
      .map(([key]) => ({
        key,
        label: rowLookup.get(key)?.label ?? key,
        section: rowLookup.get(key)?.section ?? "Other",
      }));

    if (missingAttributes.length > 0) {
      gaps.push({
        slug: provider.identity.slug,
        name: provider.identity.name,
        methods: [...provider.classification.methods],
        verificationLevel: provider.verification.level,
        reviewStatus: provider.verification.review_status,
        lastVerifiedAt: provider.status.last_verified_at,
        missingAttributes,
      });
    }
  }

  return gaps.sort((a, b) => b.missingAttributes.length - a.missingAttributes.length || a.name.localeCompare(b.name));
}

export { normalizeComparisonSelection } from "../lib/comparisonSelection.ts";
