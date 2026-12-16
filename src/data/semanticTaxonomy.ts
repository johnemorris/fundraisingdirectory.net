import { formatProviderLabel } from "./providerLabels.ts";
import { DISCOVERY_METHODS, FUNDRAISING_METHODS, type DiscoveryMethod } from "./taxonomies/methods.ts";
import { ORGANIZATION_TYPES, type OrganizationType } from "./taxonomies/organizations.ts";
import { PRODUCTS_SERVICES_BY_CATEGORY } from "./taxonomies/products-services.ts";

export type SemanticKind = "method" | "group";
export type SemanticTone = "teal" | "blue" | "purple" | "navy" | "warm";

const METHOD_TONES: Record<DiscoveryMethod, SemanticTone> = {
  "product-sales": "warm",
  "direct-donations": "teal",
  crowdfunding: "blue",
  "peer-to-peer": "purple",
  "events-activities": "navy",
  auctions: "purple",
  "pledge-athon": "teal",
  "restaurant-business-partnerships": "warm",
  sponsorships: "purple",
  "giving-matching": "blue",
};

const GROUP_TONES: Record<OrganizationType, SemanticTone> = {
  schools: "teal",
  "pto-pta": "teal",
  "sports-athletics": "blue",
  "booster-clubs": "blue",
  "churches-faith": "purple",
  "nonprofits-charities": "navy",
  "youth-organizations": "teal",
  "clubs-community": "warm",
  "arts-music-performance": "purple",
  "animal-rescue": "warm",
  "individuals-personal-causes": "blue",
};

export const METHOD_OPTIONS = DISCOVERY_METHODS.map((value) => ({
  value,
  label: formatProviderLabel(value),
  tone: METHOD_TONES[value],
}));

export const GROUP_OPTIONS = ORGANIZATION_TYPES.map((value) => ({
  value,
  label: formatProviderLabel(value),
  tone: GROUP_TONES[value],
}));

// Directory chips must always lead to a usable filter. Finder retains its
// deliberately narrower set of guided choices.
export const DIRECTORY_METHOD_OPTIONS = FUNDRAISING_METHODS.map((value) => ({
  value, label: formatProviderLabel(value),
  tone: METHOD_TONES[value as DiscoveryMethod] ?? "teal",
}));

const PRODUCT_SALES_SPECIALTIES = [
  "commemorative-keepsakes",
  ...PRODUCTS_SERVICES_BY_CATEGORY.merchandise.filter((value) => value !== "commemorative-keepsakes"),
  ...PRODUCTS_SERVICES_BY_CATEGORY["food-treats"],
  ...PRODUCTS_SERVICES_BY_CATEGORY.savings,
] as const;

export const PRODUCT_SPECIALTY_OPTIONS = PRODUCT_SALES_SPECIALTIES.map((value) => ({
  value,
  label: formatProviderLabel(value),
  tone: "warm" as SemanticTone,
}));

export function semanticClass(kind: SemanticKind, value: string) {
  const tone = kind === "method"
    ? METHOD_TONES[value as DiscoveryMethod] ?? "teal"
    : GROUP_TONES[value as OrganizationType] ?? "navy";

  return `semantic-pill semantic-${kind} semantic-${tone}`;
}

export function semanticToneClass(kind: SemanticKind, value: string) {
  const tone = kind === "method"
    ? METHOD_TONES[value as DiscoveryMethod] ?? "teal"
    : GROUP_TONES[value as OrganizationType] ?? "navy";

  return `semantic-${tone}`;
}
