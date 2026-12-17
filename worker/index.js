import { legacyRoutes } from "../src/data/legacyRoutes.js";
import { resolveStandaloneMethodRedirect } from "../src/data/categoryRoutes.js";

const legacyRouteLookup = new Map(
  legacyRoutes.flatMap((route) => {
    const canonicalPath = `/${route.path}.html`;

    return [
      [canonicalPath.toLowerCase(), canonicalPath],
      [`/${route.path}`.toLowerCase(), canonicalPath],
    ];
  }),
);

export function resolveLegacyCanonicalPath(pathname) {
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  return legacyRouteLookup.get(normalizedPath.toLowerCase()) ?? null;
}

async function serve(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === "/providers/" || pathname === "/providers") {
    const canonicalCategoryPath = resolveStandaloneMethodRedirect(url.searchParams);
    if (canonicalCategoryPath) {
      url.pathname = canonicalCategoryPath;
      url.search = "";
      return Response.redirect(url.toString(), 301);
    }
  }

  const canonicalPath = resolveLegacyCanonicalPath(pathname);

  if (canonicalPath) {
    if (pathname !== canonicalPath) {
      url.pathname = canonicalPath;

      return Response.redirect(url.toString(), 301);
    }

    // Astro's directory build emits legacy routes at
    // /Legacy-Route.html/index.html. Fetch the directory form internally so
    // Cloudflare Assets does not redirect the public canonical .html URL to
    // a trailing slash.
    url.pathname = `${canonicalPath}/`;

    return env.ASSETS.fetch(new Request(url, request));
  }

  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    const response = await serve(request, env);
    if (env.STAGING_NOINDEX !== "true") return response;

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    if (new URL(request.url).pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
          "Cache-Control": "no-store",
        },
      });
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
