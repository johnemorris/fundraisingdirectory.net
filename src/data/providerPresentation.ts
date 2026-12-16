import type { CanonicalProgram, CanonicalProvider } from "./providerSchema.ts";
import { resolveProgramEconomics } from "./providerSchema.ts";
import { formatProviderLabel } from "./providerLabels.ts";

type Economics = NonNullable<CanonicalProvider["economics"]>;
type EconomicArrangement = Economics["arrangements"][number];
type EconomicValue = EconomicArrangement["value"];
type DurationRange = CanonicalProgram["timing"]["setup_lead_time"];
type ResearchState = Economics["status"];

export const RESEARCH_STATE_COPY: Record<Exclude<ResearchState, "known">, string> = {
  "researched-unknown": "Not published by provider",
  "not-researched": "Not yet researched",
  "not-applicable": "Not applicable",
};

const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const formatNumber = (value: number) => numberFormatter.format(value);

const pluralizeUnit = (amount: number, unit: string) => {
  const normalized = unit.replaceAll("-", " ");
  return amount === 1 ? normalized.replace(/s$/, "") : normalized;
};

export const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

export function formatEconomicValue(value: EconomicValue): string {
  switch (value.kind) {
    case "amount":
      return formatCurrency(value.amount, value.currency);
    case "amount-range":
      return `${formatCurrency(value.minimum, value.currency)}–${formatCurrency(value.maximum, value.currency)}`;
    case "percentage":
      return `${formatNumber(value.percent)}%`;
    case "percentage-range":
      return `${formatNumber(value.minimum)}–${formatNumber(value.maximum)}%`;
    case "quantity":
      return `${formatNumber(value.amount)} ${pluralizeUnit(value.amount, value.unit)}`;
    case "quantity-range":
      return `${formatNumber(value.minimum)}–${formatNumber(value.maximum)} ${pluralizeUnit(value.maximum, value.unit)}`;
    case "variable":
      return value.description;
    case "tiered":
      return value.tiers
        .map((tier) => `${tier.threshold}: ${formatEconomicValue(tier.payout)}`)
        .join("; ");
  }
}

const ECONOMIC_LABELS: Record<EconomicArrangement["type"], string> = {
  "upfront-cost": "Upfront cost",
  "platform-fee": "Platform fee",
  "processing-fee": "Processing fee",
  "transaction-fee": "Transaction fee",
  "product-sale-profit": "Product-sale profit",
  "product-sale-margin": "Product-sale margin",
  "restaurant-give-back": "Restaurant give-back",
  proceeds: "Proceeds retained",
  "revenue-share": "Revenue share",
  "fixed-payout": "Payout",
  "minimum-payout": "Minimum payout",
  "minimum-order": "Minimum order",
  "minimum-sales": "Minimum sales",
  other: "Other financial term",
};

const formatDateShort = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));

export function formatEffectiveWindow(window: EconomicArrangement["effective_window"]): string | null {
  if (!window) return null;
  if (window.start_date && window.end_date) {
    return `Effective ${formatDateShort(window.start_date)}–${formatDateShort(window.end_date)}`;
  }
  if (window.start_date) return `Effective starting ${formatDateShort(window.start_date)}`;
  if (window.end_date) return `Effective through ${formatDateShort(window.end_date)}`;
  return null;
}

const decorateEconomicValue = (arrangement: EconomicArrangement) => {
  const value = formatEconomicValue(arrangement.value);
  if (arrangement.value.kind === "variable" || arrangement.value.kind === "tiered") return value;

  switch (arrangement.type) {
    case "upfront-cost": return `${value} upfront cost`;
    case "platform-fee": return `${value} platform fee`;
    case "processing-fee": return `${value} processing fee`;
    case "transaction-fee": return `${value} transaction fee`;
    case "product-sale-profit": return `${value} profit`;
    case "product-sale-margin": return `${value} margin`;
    case "restaurant-give-back": return `${value} of qualifying sales`;
    case "proceeds": return `${value} of proceeds`;
    case "revenue-share": return `${value} revenue share`;
    case "fixed-payout": return `${value} payout`;
    case "minimum-payout": return `${value} minimum payout`;
    case "minimum-order": return `${value} minimum order`;
    case "minimum-sales": return `${value} minimum sales`;
    case "other": return value;
  }
};

export const formatEconomicArrangement = (arrangement: EconomicArrangement) => {
  const windowLabel = formatEffectiveWindow(arrangement.effective_window);
  return {
    label: windowLabel ? `${ECONOMIC_LABELS[arrangement.type]} (${windowLabel})` : ECONOMIC_LABELS[arrangement.type],
    value: decorateEconomicValue(arrangement),
    basis: arrangement.basis,
    conditions: arrangement.conditions,
    caveats: arrangement.caveats,
    effectiveWindow: arrangement.effective_window,
  };
};

const formatDurationPart = (duration: NonNullable<DurationRange>["exact"]) =>
  duration ? `${formatNumber(duration.value)} ${pluralizeUnit(duration.value, duration.unit)}` : "";

export function formatDuration(duration: DurationRange): string | null {
  if (!duration) return null;
  if (duration.exact) return formatDurationPart(duration.exact);

  const minimum = formatDurationPart(duration.minimum);
  const typical = formatDurationPart(duration.typical);
  const maximum = formatDurationPart(duration.maximum);

  if (minimum && maximum) {
    const bounds = duration.minimum?.unit === duration.maximum?.unit
      ? `${formatNumber(duration.minimum.value)}–${formatNumber(duration.maximum.value)} ${pluralizeUnit(duration.maximum.value, duration.maximum.unit)}`
      : `${minimum}–${maximum}`;
    return typical ? `${bounds} (typically ${typical})` : bounds;
  }
  if (minimum) return duration.open_ended ? `At least ${minimum}; no fixed end date` : `At least ${minimum}`;
  if (maximum) return `Up to ${maximum}`;
  if (typical) return duration.open_ended ? `Typically ${typical}; no fixed end date` : `Typically ${typical}`;
  return duration.open_ended ? "Ongoing / open-ended" : null;
}

const GRADE_LABELS: Record<string, string> = {
  "pre-k": "Pre-K",
  kindergarten: "Kindergarten",
  postsecondary: "Postsecondary",
};

const formatGrade = (grade: string) => GRADE_LABELS[grade] ?? `Grade ${grade}`;

export function formatAgeRange(range: CanonicalProgram["requirements"]["age_range"]): string | null {
  if (!range) return null;
  if (range.minimum !== undefined && range.maximum !== undefined) return `Ages ${range.minimum}–${range.maximum}`;
  if (range.minimum !== undefined) return `Age ${range.minimum}+`;
  return `Up to age ${range.maximum}`;
}

export function formatGradeRange(range: CanonicalProgram["requirements"]["grade_range"]): string | null {
  if (!range) return null;
  if (range.minimum !== undefined && range.maximum !== undefined) {
    return `${formatGrade(range.minimum)}–${formatGrade(range.maximum)}`;
  }
  if (range.minimum !== undefined) return `${formatGrade(range.minimum)} and above`;
  return `Through ${formatGrade(range.maximum!)}`;
}

const LEGAL_STATUS_LABELS: Record<string, string> = {
  nonprofit: "Nonprofit",
  "registered-nonprofit": "Registered nonprofit",
  "tax-exempt": "Tax-exempt organization",
  "501c3": "501(c)(3)",
  "school-or-education": "School or educational organization",
  other: "Other provider-approved organization",
};

export const formatLegalStatus = (value: string) => LEGAL_STATUS_LABELS[value] ?? formatProviderLabel(value);

export const formatPayoutSchedule = (schedule: CanonicalProgram["timing"]["payout_schedules"][number]) => {
  const delivery = schedule.delivery_method ? ` by ${formatProviderLabel(schedule.delivery_method).toLowerCase()}` : "";
  const anchor = schedule.anchor ? ` (${schedule.anchor})` : "";
  return `${formatProviderLabel(schedule.frequency)}${delivery}${anchor}`;
};

export const resolveProgramPresentation = (
  provider: CanonicalProvider,
  program: CanonicalProgram,
  options: { referenceDate?: string; includeExpired?: boolean } = {},
) => {
  const economics = resolveProgramEconomics(provider, program, options);
  return {
    economics,
    economicsInherited: program.economics_mode === "inherit-provider",
    economicsRows: economics?.status === "known" ? economics.arrangements.map(formatEconomicArrangement) : [],
    economicsMissing: economics && economics.status !== "known" ? RESEARCH_STATE_COPY[economics.status] : null,
    requirementsMissing: program.requirements.status === "known" ? null : RESEARCH_STATE_COPY[program.requirements.status],
    timingMissing: program.timing.status === "known" ? null : RESEARCH_STATE_COPY[program.timing.status],
    logisticsMissing: program.logistics.status === "known" ? null : RESEARCH_STATE_COPY[program.logistics.status],
    programUrl: program.url ?? null,
  };
};

export interface ProfileFact {
  label: string;
  value: string;
}

export interface HybridProcessStep {
  title: string;
  description: string;
}

export const formatProviderList = (values: string[]) =>
  new Intl.ListFormat("en-US", { style: "long", type: "conjunction" }).format(values);

export function buildRequirementFacts(program: CanonicalProgram): ProfileFact[] {
  return [
    program.requirements.legal_status.length > 0 && {
      label: "Eligible organization status",
      value: formatProviderList(program.requirements.legal_status.map(formatLegalStatus)),
    },
    program.requirements.age_range && { label: "Age range", value: formatAgeRange(program.requirements.age_range) },
    program.requirements.grade_range && { label: "Grade range", value: formatGradeRange(program.requirements.grade_range) },
    program.requirements.minimum_group_size && { label: "Minimum group size", value: `${program.requirements.minimum_group_size} participants` },
    program.requirements.minimum_order && { label: "Minimum order", value: formatEconomicValue(program.requirements.minimum_order) },
    program.requirements.minimum_sales && { label: "Minimum sales", value: formatEconomicValue(program.requirements.minimum_sales) },
  ].filter(Boolean) as ProfileFact[];
}

export function buildTimingFacts(program: CanonicalProgram): ProfileFact[] {
  return [
    { label: "Setup / lead time", value: formatDuration(program.timing.setup_lead_time) },
    { label: "Campaign / event duration", value: formatDuration(program.timing.campaign_duration) },
    { label: "Fulfillment timing", value: formatDuration(program.timing.fulfillment_time) },
    { label: "Funds available", value: formatDuration(program.timing.funds_available_time) },
    { label: "Payout timing", value: formatDuration(program.timing.payout_time) },
  ].filter((fact): fact is ProfileFact => Boolean(fact.value));
}

export function buildOperationalFacts(program: CanonicalProgram): ProfileFact[] {
  const programFulfillment = program.fulfillment.filter((value) => value !== "unknown");
  return [
    program.availability_state && { label: "Program availability", value: formatProviderLabel(program.availability_state) },
    program.inventory_model !== "unknown" && { label: "Inventory", value: formatProviderLabel(program.inventory_model) },
    program.upfront_cost !== "unknown" && { label: "Upfront commitment", value: formatProviderLabel(program.upfront_cost) },
    programFulfillment.length > 0 && { label: "Fulfillment", value: formatProviderList(programFulfillment.map(formatProviderLabel)) },
    program.online_ordering !== null && { label: "Online ordering", value: program.online_ordering ? "Available" : "Not available" },
  ].filter(Boolean) as ProfileFact[];
}

export function deriveProcessSteps(content: CanonicalProvider["content"]): HybridProcessStep[] {
  if (content.process_steps && content.process_steps.length > 0) {
    return content.process_steps;
  }
  const sentences = content.how_it_works
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length <= 1) {
    return [{ title: "How campaigns work", description: content.how_it_works }];
  }
  const fallbackTitles = ["Choose & configure", "Run your campaign", "Fulfill & wrap up"];
  return sentences.slice(0, 3).map((sentence, index) => ({
    title: fallbackTitles[index] ?? `Step ${index + 1}`,
    description: sentence,
  }));
}

export const formatProviderDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${value.slice(0, 10)}T12:00:00Z`));

export function hasVerifiedResearchSources(verification: CanonicalProvider["verification"]): boolean {
  if (verification.sources.length === 0) return false;
  if (verification.level === "verified") return true;
  return verification.level === "partially-verified" && verification.review_status === "current";
}

export function buildHybridEssentialFacts(
  provider: CanonicalProvider,
  primaryPresentation: ReturnType<typeof resolveProgramPresentation> | null,
): ProfileFact[] {
  const primaryProgram = provider.programs[0];
  const upfrontValue = primaryProgram && primaryProgram.upfront_cost !== "unknown"
    ? formatProviderLabel(primaryProgram.upfront_cost)
    : "Check program terms";

  const channels = [...new Set(provider.programs.flatMap((program) => program.channels))].map(formatProviderLabel);
  const fulfillmentValues = primaryProgram
    ? primaryProgram.fulfillment.filter((value) => value !== "unknown").map(formatProviderLabel)
    : [];
  const orderingValue = fulfillmentValues.length > 0
    ? `${formatProviderList(channels)} · ${formatProviderList(fulfillmentValues)}`
    : channels.length > 0
      ? formatProviderList(channels)
      : "Direct with provider";

  const arrangements = primaryPresentation?.economics?.status === "known"
    ? primaryPresentation.economics.arrangements
    : [];
  const economicsRows = primaryPresentation?.economicsRows ?? [];
  const minimumRowIndex = arrangements.findIndex((item) => item.type === "minimum-order");
  const nonUpfrontIndex = arrangements.findIndex((item) => item.type !== "upfront-cost");
  const pricingIndex = minimumRowIndex !== -1
    ? minimumRowIndex
    : nonUpfrontIndex !== -1
      ? nonUpfrontIndex
      : 0;
  const pricingHighlight = economicsRows[pricingIndex];
  const termsValue = pricingHighlight
    ? `${pricingHighlight.label}: ${pricingHighlight.value}`
    : primaryProgram?.requirements.editorial_summary ?? primaryPresentation?.economicsMissing ?? "Verified terms below";

  const countryLabels = provider.geography.countries.map((code) =>
    code === "US" ? "United States" : code === "CA" ? "Canada" : code,
  );
  const availabilityScope = provider.geography.scope.map(formatProviderLabel).join(", ");
  const availabilityValue = countryLabels.length > 0
    ? `${availabilityScope} (${countryLabels.join(", ")})`
    : availabilityScope;

  return [
    { label: "Availability", value: availabilityValue },
    { label: "Upfront commitment", value: upfrontValue },
    { label: "Key pricing term", value: termsValue },
    { label: "Ordering & delivery", value: orderingValue },
  ];
}
