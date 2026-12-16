import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { load } from "js-yaml";
import { comparisonRecord } from "../src/data/providerComparison.ts";
import { formatProviderLabel } from "../src/data/providerLabels.ts";
import { providerSchema } from "../src/data/providerSchema.ts";
import { PRODUCT_SPECIALTY_OPTIONS } from "../src/data/semanticTaxonomy.ts";
import { SITE_ROUTES } from "../src/data/site.ts";
import { DISCOVERY_METHODS, FUNDRAISING_METHODS } from "../src/data/taxonomies/methods.ts";
import { PRODUCTS_SERVICES } from "../src/data/taxonomies/products-services.ts";
import { serializeFinderProvider } from "../src/data/finderProviders.ts";
import { rankProviderMatches, SCORING_WEIGHTS } from "../src/lib/finderScoring.js";
import { buildProviderSearchText, providerSearchMatches } from "../src/lib/providerSearch.ts";

const loadProviders = async () => Promise.all(
  (await readdir("src/content/providers"))
    .filter((file) => file.endsWith(".yaml"))
    .map(async (file) => providerSchema.parse(load(await readFile(`src/content/providers/${file}`, "utf8")))),
);

test("commemorative-keepsakes subtype sits beneath Product Sales without altering method IDs or generic goods", async () => {
  assert.ok(PRODUCTS_SERVICES.includes("commemorative-keepsakes"));
  assert.ok(PRODUCT_SPECIALTY_OPTIONS.some((option) => option.value === "commemorative-keepsakes"));
  assert.equal(formatProviderLabel("commemorative-keepsakes"), "Commemorative & Custom Keepsakes");
  assert.equal(FUNDRAISING_METHODS.includes("commemorative-keepsakes"), false);
  assert.equal(DISCOVERY_METHODS.includes("commemorative-keepsakes"), false);

  const providers = await loadProviders();
  const keepsakeSlugs = providers
    .filter((provider) => provider.classification.products_services.includes("commemorative-keepsakes"))
    .map((provider) => provider.identity.slug)
    .sort();

  assert.deepEqual(keepsakeSlugs, ["beacon-design", "bricks-r-us", "morris-press-cookbooks", "square-1-art", "tom-pollard-designs"]);
  for (const slug of keepsakeSlugs) {
    const provider = providers.find((item) => item.identity.slug === slug);
    assert.ok(provider.classification.methods.includes("product-sales"));
    assert.equal(provider.editorial.profile_layout, "hybrid");
    assert.equal(provider.content.process_steps.length, 3);
    assert.ok(provider.programs.every((program) => !program.local_discovery));
    assert.ok(provider.programs.every((program) => program.products_services.includes("commemorative-keepsakes")));
  }
  for (const genericSlug of ["bonfire", "custom-ink-fundraising", "charleston-wrap", "booster"]) {
    const generic = providers.find((item) => item.identity.slug === genericSlug);
    assert.equal(generic.classification.products_services.includes("commemorative-keepsakes"), false);
  }
});

test("Bricks R Us, Square 1 Art, and Morris Press preserve deduplication, pilot isolation, and natural search terms", async () => {
  const providers = await loadProviders();
  assert.equal(new Set(providers.map((p) => p.identity.slug)).size, providers.length);
  assert.equal(new Set(providers.map((p) => p.identity.brand_id)).size, providers.length);
  assert.equal(new Set(providers.map((p) => p.meta.id)).size, providers.length);

  for (const heldSlug of ["b-and-d", "b-d-donor-recognition", "fund-raisers-sports"]) {
    assert.equal(providers.some((p) => p.identity.slug === heldSlug), false);
  }

  const bricks = providers.find((p) => p.identity.slug === "bricks-r-us");
  assert.equal(bricks.meta.id.startsWith("prov_500"), false);
  assert.equal(bricks.programs.some((program) => Boolean(program.local_discovery)), false);
  assert.equal(bricks.affiliation.type, "none");
  assert.equal(bricks.editorial.featured, false);
  assert.deepEqual(bricks.classification.methods, ["product-sales"]);
  assert.equal(bricks.identity.contact?.email, "fundraising@bricksrus.com");
  assert.equal(bricks.identity.contact?.phone, "888-692-7425");

  const searchMap = new Map(providers.map((p) => [p.identity.slug, buildProviderSearchText(p)]));
  for (const query of ["Bricks R Us", "BricksRUs", "buy a brick", "engraved bricks", "pavers", "memorial", "memorials", "donor recognition"]) {
    assert.ok(providerSearchMatches(searchMap.get("bricks-r-us"), query), `Bricks R Us should match "${query}"`);
  }
  for (const query of ["student art", "ornaments"]) {
    assert.ok(providerSearchMatches(searchMap.get("square-1-art"), query), `Square 1 Art should match "${query}"`);
  }
  assert.ok(providerSearchMatches(searchMap.get("morris-press-cookbooks"), "cookbooks"));
  assert.equal(providerSearchMatches(searchMap.get("bricks-r-us"), "cookbooks"), false);
});

test("conditional financial terms and order-quantity vs group-size distinctions are preserved", async () => {
  const providers = await loadProviders();
  const bricks = providers.find((p) => p.identity.slug === "bricks-r-us");
  const square1 = providers.find((p) => p.identity.slug === "square-1-art");
  const morris = providers.find((p) => p.identity.slug === "morris-press-cookbooks");

  assert.equal(bricks.programs[0].requirements.minimum_group_size, null);
  assert.equal(bricks.programs[0].requirements.minimum_order, null);
  const bricksCompare = comparisonRecord(bricks);
  assert.match(bricksCompare.fields[5].join(" "), /\$25 total fee/);
  assert.match(bricksCompare.fields[5].join(" "), /10 bricks or fewer/);
  assert.match(bricksCompare.fields[3].join(" "), /3\.6% \+ \$0\.43/);

  const squareCompare = comparisonRecord(square1);
  assert.match(squareCompare.fields[4].join(" "), /25%.*33%.*38%/);

  assert.deepEqual(morris.programs[0].requirements.minimum_order, { kind: "quantity", amount: 100, unit: "books" });
  const morrisCompare = comparisonRecord(morris);
  assert.match(morrisCompare.fields[5].join(" "), /100 books/);
  assert.match(morrisCompare.fields[5].join(" "), /37 days/);
});

test("Finder keeps existing scoring weights and matches keepsake providers under Product Sales", async () => {
  assert.equal(SCORING_WEIGHTS.provider.groupMatch, 28);
  assert.equal(SCORING_WEIGHTS.provider.methodMatch, 24);

  const providers = (await loadProviders())
    .filter((p) => !p.meta.deleted && p.status.lifecycle === "active")
    .map(serializeFinderProvider);
  const matches = rankProviderMatches(providers, {
    group: "schools",
    methods: ["product-sales"],
    constraints: ["no-food"],
  });
  for (const slug of ["bricks-r-us", "square-1-art", "morris-press-cookbooks", "tom-pollard-designs"]) {
    assert.ok(matches.some((match) => match.providerSlug === slug && match.score > 0), `Finder should match ${slug}`);
  }
});

test("directory refinement, category page, and SEO wiring cover Commemorative & Custom Keepsakes", async () => {
  assert.equal(SITE_ROUTES.commemorativeKeepsakes, "/fundraisers/commemorative-keepsakes/");
  const [filterFields, directory, layout, header, footer, sitemap, specialtyIntro, specialtyGuide, specialtyData] = await Promise.all([
    readFile("src/components/ProviderFilterFields.astro", "utf8"),
    readFile("src/components/directory/ProviderDirectory.astro", "utf8"),
    readFile("src/layouts/SiteLayout.astro", "utf8"),
    readFile("src/components/SiteHeader.astro", "utf8"),
    readFile("src/components/SiteFooter.astro", "utf8"),
    readFile("src/pages/sitemap.xml.ts", "utf8"),
    readFile("src/components/directory/SpecialtyCategoryIntro.astro", "utf8"),
    readFile("src/components/directory/SpecialtyCategoryGuide.astro", "utf8"),
    readFile("src/data/specialtyPages.ts", "utf8"),
  ]);
  assert.match(filterFields, /data-filter-facet-kind="product"/);
  assert.match(filterFields, /name="product"/);
  assert.match(directory, /nextProducts:\s*data\.getAll\("product"\)/);
  assert.match(directory, /data-product-specialty-callout/);
  assert.match(directory, /commemorativeCategory/);
  assert.match(directory, /<SpecialtyCategoryIntro/);
  assert.match(directory, /<SpecialtyCategoryGuide/);
  assert.match(specialtyData, /What kind of keepsake fundraiser fits your group\?/);
  assert.match(specialtyData, /Permanent installations/);
  assert.match(specialtyData, /Take-home keepsakes/);
  assert.match(specialtyData, /Before you get started/);
  assert.match(specialtyData, /More about planning a keepsake fundraiser/);
  assert.match(specialtyIntro, /<details class="specialty-more-disclosure"/);
  assert.match(specialtyGuide, /<details class="specialty-faq-item"/);
  assert.doesNotMatch(specialtyGuide, /FAQPage/);
  assert.doesNotMatch(header, /Commemorative\s+(?:&amp;\s+Custom\s+)?Keepsakes/i);
  assert.doesNotMatch(header, /data-provider-child="commemorative-keepsakes"/);
  assert.match(footer, /SITE_ROUTES\.commemorativeKeepsakes/);
  assert.match(layout, /SITE_ROUTES\.commemorativeKeepsakes/);
  assert.match(sitemap, /SITE_ROUTES\.commemorativeKeepsakes/);
});
