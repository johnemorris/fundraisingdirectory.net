export const CANONICAL_METHOD_ROUTES = {
  crowdfunding: "/fundraisers/crowdfunding/",
  "product-sales": "/fundraisers/product-sales/",
};

export const CANONICAL_PRODUCT_ROUTES = {
  "commemorative-keepsakes": "/fundraisers/commemorative-keepsakes/",
};

export const CANONICAL_GROUP_ROUTES = {
  schools: "/providers/schools/",
};

/**
 * Returns a canonical SEO landing route when the query string represents a
 * standalone single-method directory filter (no combined filters, compare
 * selections, or extra parameters).
 */
export function resolveStandaloneMethodRedirect(searchParams) {
  const keys = [...searchParams.keys()];
  if (keys.length !== 1 || keys[0] !== "method") return null;
  const values = searchParams.getAll("method");
  if (values.length !== 1) return null;
  return CANONICAL_METHOD_ROUTES[values[0]] ?? null;
}
