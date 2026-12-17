import assert from "node:assert/strict";
import test from "node:test";
import {
  HISTORICAL_DISPOSITIONS,
  historicalUrlCorpus,
} from "../src/data/historicalUrlCorpus.js";
import { legacyRoutes } from "../src/data/legacyRoutes.js";
import worker, { resolveLegacyCanonicalPath } from "./index.js";

const assets = {
  fetch() {
    return new Response("Not found", { status: 404 });
  },
};

function createRenderingAssets(requests) {
  return {
    fetch(request) {
      requests.push(request.url);
      return new Response("Rendered legacy page", { status: 200 });
    },
  };
}

test("normalizes known legacy route variants to one canonical URL", () => {
  const cases = new Map([
    ["/Educational-Resources.html/", "/Educational-Resources.html"],
    ["/Educational-reSources.html/", "/Educational-Resources.html"],
    ["/educational-Resources.html", "/Educational-Resources.html"],
    ["/Gymnastics-Fundraising", "/Gymnastics-Fundraising.html"],
    ["/gymnastics-fundraising/", "/Gymnastics-Fundraising.html"],
    ["/4-h-fundraising", "/4-H-Fundraising.html"],
  ]);

  for (const [input, expected] of cases) {
    assert.equal(resolveLegacyCanonicalPath(input), expected);
  }
});

test("does not match unrelated or ambiguous paths", () => {
  const unknownPaths = [
    "/Educational-Resources-extra.html",
    "/Educational-Resources.html/extra",
    "/not-a-real-route",
    "/",
  ];

  for (const pathname of unknownPaths) {
    assert.equal(resolveLegacyCanonicalPath(pathname), null);
  }
});

test("the full legacy inventory has unique, extensionless-safe matches", () => {
  const lowercasePaths = legacyRoutes.map((route) => route.path.toLowerCase());

  assert.equal(new Set(lowercasePaths).size, legacyRoutes.length);

  for (const route of legacyRoutes) {
    assert.equal(
      resolveLegacyCanonicalPath(`/${route.path}`),
      `/${route.path}.html`,
    );
    assert.equal(
      resolveLegacyCanonicalPath(`/${route.path}.html/`),
      `/${route.path}.html`,
    );
  }
});

test("the recovered historical URL corpus has an intentional disposition", () => {
  assert.equal(historicalUrlCorpus.length, legacyRoutes.length + 1);
  assert.equal(
    new Set(historicalUrlCorpus.map((entry) => entry.url.toLowerCase())).size,
    historicalUrlCorpus.length,
  );
  assert.deepEqual(
    historicalUrlCorpus.filter(
      (entry) => !HISTORICAL_DISPOSITIONS.includes(entry.disposition),
    ),
    [],
  );
  assert.deepEqual(
    historicalUrlCorpus.filter((entry) => entry.disposition === "unresolved"),
    [],
  );
});

test("redirects permanently without dropping the query string", async () => {
  const response = await worker.fetch(
    new Request(
      "https://fundraisingdirectory.net/educational-resources.html/?source=legacy",
    ),
    { ASSETS: assets },
  );

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get("location"),
    "https://fundraisingdirectory.net/Educational-Resources.html?source=legacy",
  );
});

test("serves canonical legacy HTML URLs through the directory-index asset without redirecting", async () => {
  const requests = [];
  const response = await worker.fetch(
    new Request(
      "https://fundraisingdirectory.net/Fundraising-Resources.html?source=test",
    ),
    { ASSETS: createRenderingAssets(requests) },
  );

  assert.equal(response.status, 200);
  assert.deepEqual(requests, [
    "https://fundraisingdirectory.net/Fundraising-Resources.html/?source=test",
  ]);
});

test("redirects a trailing-slash legacy HTML URL exactly once and preserves its query", async () => {
  const requests = [];
  const response = await worker.fetch(
    new Request(
      "https://fundraisingdirectory.net/Fundraising-Resources.html/?source=test",
    ),
    { ASSETS: createRenderingAssets(requests) },
  );

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get("location"),
    "https://fundraisingdirectory.net/Fundraising-Resources.html?source=test",
  );
  assert.deepEqual(requests, []);
});

test("serves every canonical legacy HTML route through its directory-index asset", async () => {
  for (const route of legacyRoutes) {
    const canonicalPath = `/${route.path}.html`;
    const requests = [];
    const response = await worker.fetch(
      new Request(`https://fundraisingdirectory.net${canonicalPath}`),
      { ASSETS: createRenderingAssets(requests) },
    );

    assert.equal(response.status, 200, canonicalPath);
    assert.deepEqual(requests, [
      `https://fundraisingdirectory.net${canonicalPath}/`,
    ]);
  }
});

test("normalizes every legacy variant directly and preserves query strings", async () => {
  for (const route of legacyRoutes) {
    const canonicalPath = `/${route.path}.html`;
    const variants = [
      `/${route.path}`,
      `${canonicalPath}/`,
      canonicalPath.toLowerCase(),
    ];

    for (const variant of new Set(variants)) {
      const response = await worker.fetch(
        new Request(`https://fundraisingdirectory.net${variant}?source=audit`),
        { ASSETS: assets },
      );

      assert.equal(response.status, 301, variant);
      assert.equal(
        response.headers.get("location"),
        `https://fundraisingdirectory.net${canonicalPath}?source=audit`,
        variant,
      );
    }
  }
});

test("passes unknown paths through to asset 404 handling", async () => {
  const response = await worker.fetch(
    new Request("https://fundraisingdirectory.net/not-a-real-route"),
    { ASSETS: assets },
  );

  assert.equal(response.status, 404);
});

test("staging prevents indexing on assets, redirects and 404s without changing production", async () => {
  for(const path of ["/", "/Candy", "/not-a-real-route"]){
    const staging=await worker.fetch(new Request('https://staging.example'+path),{ASSETS:assets,STAGING_NOINDEX:'true'});
    assert.equal(staging.headers.get('X-Robots-Tag'),'noindex, nofollow, noarchive');
    const production=await worker.fetch(new Request('https://fundraisingdirectory.net'+path),{ASSETS:assets});
    assert.equal(production.headers.get('X-Robots-Tag'),null);
    assert.equal(staging.status,production.status);
  }
  const robots=await worker.fetch(new Request('https://staging.example/robots.txt'),{ASSETS:assets,STAGING_NOINDEX:'true'});
  assert.match(await robots.text(),/Disallow: \//);
  const compressedAssets={fetch:async()=>new Response('old robots',{headers:{'Content-Encoding':'gzip','Content-Length':'999','ETag':'old'}})};
  const replacement=await worker.fetch(new Request('https://staging.example/robots.txt'),{ASSETS:compressedAssets,STAGING_NOINDEX:'true'});
  assert.equal(replacement.headers.get('Content-Encoding'),null);assert.equal(replacement.headers.get('Content-Length'),null);assert.equal(replacement.headers.get('ETag'),null);
});

test("redirects standalone crowdfunding and product-sales query URLs without breaking combined filters", async () => {
  for (const [query, target] of [
    ["?method=crowdfunding", "https://fundraisingdirectory.net/fundraisers/crowdfunding/"],
    ["?method=product-sales", "https://fundraisingdirectory.net/fundraisers/product-sales/"],
  ]) {
    const res = await worker.fetch(new Request(`https://fundraisingdirectory.net/providers/${query}`), { ASSETS: assets });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get("location"), target);
  }

  for (const query of [
    "?method=crowdfunding&group=schools",
    "?method=product-sales&compare=bonfire",
    "?method=events-activities",
  ]) {
    const res = await worker.fetch(new Request(`https://fundraisingdirectory.net/providers/${query}`), {
      ASSETS: { fetch: async () => new Response("ok", { status: 200 }) },
    });
    assert.equal(res.status, 200);
  }
});
