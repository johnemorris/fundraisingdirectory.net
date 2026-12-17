import type { CanonicalProvider } from "./providerSchema.ts";
import { FUNDRAISING_METHODS, type FundraisingMethod } from "./taxonomies/methods.ts";

export type RequirementTier = "required" | "recommended" | "optional";

export interface AttributeApplicabilityRule {
  key: string;
  label: string;
  section: string;
  applicableMethods: readonly FundraisingMethod[] | "all";
  requirementTier: RequirementTier;
  acceptableEvidence: string;
  unavailableRepresentation: string;
  notApplicableCondition: string;
}

export const PLATFORM_FEE_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "crowdfunding",
  "direct-donations",
  "peer-to-peer",
  "pledge-athon",
  "auctions",
  "giving-matching",
  "sponsorships",
];

export const PROCESSING_FEE_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "crowdfunding",
  "direct-donations",
  "peer-to-peer",
  "pledge-athon",
  "auctions",
  "giving-matching",
  "sponsorships",
];

export const PROCEEDS_PROFIT_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "restaurant-business-partnerships",
  "everyday-passive-fundraising",
  "collection-reuse-fundraising",
  "in-kind-resource-fundraising",
  "events-activities",
  "sponsorships",
  "giving-matching",
];

export const MINIMUM_COMMITMENT_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "restaurant-business-partnerships",
  "collection-reuse-fundraising",
  "events-activities",
  "in-kind-resource-fundraising",
  "sponsorships",
  "everyday-passive-fundraising",
];

export const FULFILLMENT_TIME_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "in-kind-resource-fundraising",
  "collection-reuse-fundraising",
];

export const FULFILLMENT_METHOD_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "in-kind-resource-fundraising",
  "collection-reuse-fundraising",
  "events-activities",
  "auctions",
  "everyday-passive-fundraising",
  "restaurant-business-partnerships",
];

export const ONLINE_ORDERING_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "restaurant-business-partnerships",
  "everyday-passive-fundraising",
  "events-activities",
  "auctions",
];

export const INVENTORY_MODEL_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "in-kind-resource-fundraising",
  "collection-reuse-fundraising",
  "everyday-passive-fundraising",
];

export const PRODUCTS_SERVICES_APPLICABLE_METHODS: readonly FundraisingMethod[] = [
  "product-sales",
  "restaurant-business-partnerships",
  "in-kind-resource-fundraising",
  "collection-reuse-fundraising",
  "everyday-passive-fundraising",
  "events-activities",
];

export const ATTRIBUTE_APPLICABILITY_RULES: readonly AttributeApplicabilityRule[] = [
  {
    key: "platform-fee",
    label: "Platform fee",
    section: "Pricing and financial terms",
    applicableMethods: PLATFORM_FEE_APPLICABLE_METHODS,
    requirementTier: "required",
    acceptableEvidence: "Official pricing, fee schedule, or terms page stating platform % or flat fee (or explicit $0 / 0%).",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "Non-platform methods (restaurants, product resale, collections, in-kind, local venues) unless a platform fee is documented.",
  },
  {
    key: "processing-fee",
    label: "Processing / transaction fee",
    section: "Pricing and financial terms",
    applicableMethods: PROCESSING_FEE_APPLICABLE_METHODS,
    requirementTier: "required",
    acceptableEvidence: "Official pricing or checkout documentation stating card/ACH/transaction fee rates.",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "In-person dining, physical product resale with bundled margin, or non-payment models unless separate processing fees apply.",
  },
  {
    key: "proceeds-profit",
    label: "Proceeds / profit model",
    section: "Pricing and financial terms",
    applicableMethods: PROCEEDS_PROFIT_APPLICABLE_METHODS,
    requirementTier: "required",
    acceptableEvidence: "Official program page or catalog stating profit %, giveback %, or fixed payout.",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "Pure donation/crowdfunding/grant platforms where organizers keep 100% of donations minus fees, unless a revenue-share is documented.",
  },
  {
    key: "upfront-cost",
    label: "Upfront cost",
    section: "Pricing and financial terms",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official pricing, FAQ, or onboarding terms confirming $0/free to start or required starter fee/deposit.",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "Only when explicitly marked not-applicable at program level.",
  },
  {
    key: "minimum-commitment",
    label: "Minimum order / sales",
    section: "Pricing and financial terms",
    applicableMethods: MINIMUM_COMMITMENT_APPLICABLE_METHODS,
    requirementTier: "recommended",
    acceptableEvidence: "Official program terms stating minimum order quantity, minimum sales ($), or minimum payout threshold.",
    unavailableRepresentation: "Unavailable when applicable and unknown; Not applicable when verified none exists for donation platforms.",
    notApplicableCondition: "Digital donation/crowdfunding/grant platforms when verified with no minimum order or sales requirement.",
  },
  {
    key: "setup-lead-time",
    label: "Setup / lead time",
    section: "Timing and operations",
    applicableMethods: "all",
    requirementTier: "recommended",
    acceptableEvidence: "Official FAQ, booking form, or onboarding guide stating advance booking window, approval time, or setup duration.",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "Only when explicitly marked not-applicable.",
  },
  {
    key: "payout-timing",
    label: "Payout timing",
    section: "Timing and operations",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official FAQ or terms stating payout cadence, bank transfer days, or check delivery window.",
    unavailableRepresentation: "Unavailable (with 'Not publicly disclosed' or 'Research incomplete' qualifier).",
    notApplicableCondition: "Pure in-kind supply/goods programs where no cash payout occurs.",
  },
  {
    key: "fulfillment-time",
    label: "Fulfillment / delivery time",
    section: "Timing and operations",
    applicableMethods: FULFILLMENT_TIME_APPLICABLE_METHODS,
    requirementTier: "recommended",
    acceptableEvidence: "Official shipping, production, or delivery timeline documentation.",
    unavailableRepresentation: "Unavailable when physical fulfillment applies; Not applicable for digital/in-person dining/event models.",
    notApplicableCondition: "Digital donation platforms, restaurant nights, and non-shipping event models.",
  },
  {
    key: "fulfillment-method",
    label: "Fulfillment method",
    section: "Timing and operations",
    applicableMethods: FULFILLMENT_METHOD_APPLICABLE_METHODS,
    requirementTier: "required",
    acceptableEvidence: "Official program description of direct-to-supporter shipping, group delivery, local pickup, or on-site redemption.",
    unavailableRepresentation: "Unavailable when applicable and unknown.",
    notApplicableCondition: "Pure digital donation/crowdfunding/grant/matching models with no physical fulfillment.",
  },
  {
    key: "channels",
    label: "Channels",
    section: "Timing and operations",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official program page confirming online, in-person, or hybrid participation.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "legal-status",
    label: "Eligible organizations",
    section: "Eligibility and requirements",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official eligibility rules specifying 501(c)(3), school, nonprofit, or open individual/group eligibility.",
    unavailableRepresentation: "Unavailable when requirements.status !== 'known'.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "age-grade",
    label: "Age / grade range",
    section: "Eligibility and requirements",
    applicableMethods: "all",
    requirementTier: "optional",
    acceptableEvidence: "Official program rules specifying student grade levels or participant age bounds.",
    unavailableRepresentation: "Unavailable when requirements.status !== 'known'.",
    notApplicableCondition: "Verified requirements with no age or grade restriction.",
  },
  {
    key: "group-size",
    label: "Minimum group size",
    section: "Eligibility and requirements",
    applicableMethods: "all",
    requirementTier: "optional",
    acceptableEvidence: "Official program rules specifying minimum participants/players/students.",
    unavailableRepresentation: "Unavailable when requirements.status !== 'known'.",
    notApplicableCondition: "Verified requirements with no minimum group size.",
  },
  {
    key: "geography",
    label: "Geographic availability",
    section: "Eligibility and requirements",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official availability, store locator, or terms specifying countries, states, or local participation.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "approaches",
    label: "Fundraising methods",
    section: "Fundraising methods",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Canonical method classification verified against official program pages.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "products-services",
    label: "Products / services",
    section: "Fundraising methods",
    applicableMethods: PRODUCTS_SERVICES_APPLICABLE_METHODS,
    requirementTier: "recommended",
    acceptableEvidence: "Official catalog, menu, or program description.",
    unavailableRepresentation: "Unavailable if product-sales and empty.",
    notApplicableCondition: "Pure donation, crowdfunding, grant, sponsorship, or matching models with no products/services.",
  },
  {
    key: "program-count",
    label: "Documented programs",
    section: "Fundraising methods",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Canonical program records.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "program-summary",
    label: "Program summary",
    section: "Detailed program information",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Official program overview.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "online-ordering",
    label: "Online ordering",
    section: "Detailed program information",
    applicableMethods: ONLINE_ORDERING_APPLICABLE_METHODS,
    requirementTier: "recommended",
    acceptableEvidence: "Official FAQ or ordering flow confirming whether supporters can order online/via app.",
    unavailableRepresentation: "Unavailable when applicable and null.",
    notApplicableCondition: "Non-ordering models (crowdfunding, direct donations, pledge-athons, grants, collections, in-kind).",
  },
  {
    key: "inventory-model",
    label: "Inventory model",
    section: "Detailed program information",
    applicableMethods: INVENTORY_MODEL_APPLICABLE_METHODS,
    requirementTier: "recommended",
    acceptableEvidence: "Official program flow confirming no-inventory, preorder, or upfront inventory.",
    unavailableRepresentation: "Unavailable when applicable and unknown.",
    notApplicableCondition: "Non-inventory models (donations, crowdfunding, restaurants, events, grants, sponsorships).",
  },
  {
    key: "financial-conditions",
    label: "Financial conditions & caveats",
    section: "Restrictions and exceptions",
    applicableMethods: "all",
    requirementTier: "recommended",
    acceptableEvidence: "Official terms, exclusions, and conditional fee/payout rules.",
    unavailableRepresentation: "Unavailable when economics.status !== 'known'.",
    notApplicableCondition: "Verified economics with no special conditions or caveats.",
  },
  {
    key: "participation-restrictions",
    label: "Participation restrictions",
    section: "Restrictions and exceptions",
    applicableMethods: "all",
    requirementTier: "recommended",
    acceptableEvidence: "Official eligibility exclusions, frequency limits, or operational restrictions.",
    unavailableRepresentation: "Unavailable when requirements.status !== 'known'.",
    notApplicableCondition: "Verified requirements with no additional restrictions.",
  },
  {
    key: "verification-status",
    label: "Verification status",
    section: "Sources and verification",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Canonical verification metadata.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "last-verified",
    label: "Last verified",
    section: "Sources and verification",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "Canonical last_verified_at date.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
  {
    key: "sources",
    label: "Reviewed sources",
    section: "Sources and verification",
    applicableMethods: "all",
    requirementTier: "required",
    acceptableEvidence: "At least one verified primary or official source URL.",
    unavailableRepresentation: "Unavailable.",
    notApplicableCondition: "Never not-applicable.",
  },
];

export function isMethodApplicableForRule(
  rule: AttributeApplicabilityRule,
  methods: readonly FundraisingMethod[],
): boolean {
  if (rule.applicableMethods === "all") return true;
  return methods.some((method) => (rule.applicableMethods as readonly FundraisingMethod[]).includes(method));
}

export function getMethodApplicabilityMatrix(): Record<
  FundraisingMethod,
  Record<string, { applicable: boolean; tier: RequirementTier }>
> {
  const matrix = {} as Record<
    FundraisingMethod,
    Record<string, { applicable: boolean; tier: RequirementTier }>
  >;
  for (const method of FUNDRAISING_METHODS) {
    matrix[method] = {};
    for (const rule of ATTRIBUTE_APPLICABILITY_RULES) {
      matrix[method][rule.key] = {
        applicable: isMethodApplicableForRule(rule, [method]),
        tier: rule.requirementTier,
      };
    }
  }
  return matrix;
}

export function isPureInKindProvider(provider: CanonicalProvider): boolean {
  return provider.classification.methods.every((m) => m === "in-kind-resource-fundraising");
}
