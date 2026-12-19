export interface InactiveComparisonProvider {
  slug: string;
  name: string;
}

export function normalizeComparisonSelection(values: string[], available: string[]) {
  return [...new Set(values)].filter((slug) => available.includes(slug)).slice(0, 4);
}

export function resolveComparisonSelection(
  values: string[],
  available: string[],
  inactiveProviders: InactiveComparisonProvider[] = [],
) {
  const uniqueValues = [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  const inactiveBySlug = new Map(inactiveProviders.map((provider) => [provider.slug, provider]));
  const excludedInactive = uniqueValues
    .map((slug) => inactiveBySlug.get(slug))
    .filter((provider): provider is InactiveComparisonProvider => Boolean(provider));
  const selected = normalizeComparisonSelection(uniqueValues, available);
  const notice = excludedInactive.length > 0
    ? `Excluded inactive or discontinued ${excludedInactive.length === 1 ? "provider" : "providers"}: ${excludedInactive.map((p) => p.name).join(", ")}. Active comparisons only include currently available programs.`
    : null;
  return { selected, excludedInactive, notice };
}
