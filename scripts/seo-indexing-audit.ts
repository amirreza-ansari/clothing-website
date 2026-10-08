/** Read-only HTTP checks. No credentials, database access or indexing submissions. */
import { load } from "cheerio";

const argument = (name: string, fallback: string) => process.argv.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3) || fallback;
const origin = new URL(argument("origin", "https://lapiran.com"));
const canonical = new URL(argument("canonical-origin", origin.origin));
for (const url of [origin, canonical]) {
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Pass an HTTP(S) origin without credentials, path or query");
}
const failures: { url: string; reason: string }[] = [];
const pages: object[] = [];
const fail = (url: string, reason: string) => failures.push({ url, reason });
const local = (url: URL) => new URL(`${url.pathname}${url.search}`, origin).href;
const get = (url: string) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "LapiranSEOAudit/1.0" } });

async function sitemap(path = "/sitemap.xml", seen = new Set<string>()): Promise<string[]> {
  if (seen.has(path)) throw new Error("Repeated sitemap document");
  seen.add(path);
  const response = await get(new URL(path, origin).href);
  if (response.status !== 200) throw new Error(`Sitemap returned ${response.status}: ${path}`);
  const $ = load(await response.text(), { xmlMode: true });
  if ($("sitemapindex").length) {
    const urls: string[] = [];
    for (const entry of $("sitemap > loc").map((_, el) => $(el).text()).get()) {
      const url = new URL(entry);
      if (url.origin !== canonical.origin) throw new Error("Sitemap points outside the canonical origin");
      urls.push(...await sitemap(url.pathname, seen));
    }
    return urls;
  }
  if ($("urlset").length !== 1) throw new Error("Invalid sitemap XML");
  return $("url > loc").map((_, el) => $(el).text()).get();
}

async function inspect(url: string, indexable: boolean) {
  try {
    const parsed = new URL(url);
    if (parsed.origin !== canonical.origin) { fail(url, "Wrong sitemap origin"); return; }
    const response = await get(local(parsed));
    const $ = load(await response.text());
    const robots = [response.headers.get("x-robots-tag") ?? "", ...$('meta[name="robots"], meta[name="googlebot"]').map((_, el) => $(el).attr("content") || "").get()];
    const canonicals = $('head link[rel="canonical"]').map((_, el) => $(el).attr("href") || "").get();
    const summary = { url, status: response.status, canonical: canonicals, robots, title: $("title").text(), h1: $("h1").map((_, el) => $(el).text()).get(), schemaTypes: [] as string[] };
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const json = JSON.parse($(el).text());
        for (const node of Array.isArray(json) ? json : json["@graph"] || [json]) if (node["@type"]) summary.schemaTypes.push(node["@type"]);
      } catch { fail(url, "Invalid JSON-LD"); }
    });
    pages.push(summary);
    if (response.status !== 200) fail(url, `Expected 200, got ${response.status}`);
    if (canonicals.length !== 1) fail(url, "Expected one canonical in initial HTML");
    else if (new URL(canonicals[0]).href !== parsed.href) fail(url, "Canonical differs from requested URL");
    if (indexable) {
      if (robots.some(value => /\b(noindex|none)\b/i.test(value))) fail(url, "Sitemap page is noindex");
      if (!summary.title || summary.h1.length !== 1) fail(url, "Missing title or non-unique H1");
      if (parsed.search) fail(url, "Unexpected query URL in sitemap");
      if (parsed.pathname === "/" && !$('main a[href^="/product/"]').length) fail(url, "No product links in homepage HTML");
    } else if (!robots.some(value => /\bnoindex\b/i.test(value))) fail(url, "Expected noindex");
  } catch (error) { fail(url, error instanceof Error ? error.message : "Request failed"); }
}

async function main() {
  const entries = await sitemap();
  const urls = [...new Set(entries)];
  if (entries.length !== urls.length) fail("/sitemap.xml", "Duplicate sitemap URLs");
  if (!urls.length) fail("/sitemap.xml", "Empty production sitemap");
  for (let start = 0; start < urls.length; start += 4) await Promise.all(urls.slice(start, start + 4).map(url => inspect(url, true)));
  for (const path of ["/products?brands=philips", "/blog?tag=surface"]) await inspect(new URL(path, canonical).href, false);
  const robotsResponse = await get(new URL("/robots.txt", origin).href);
  const robotsText = await robotsResponse.text();
  if (robotsResponse.status !== 200 || !robotsText.includes(`Sitemap: ${canonical.origin}/sitemap.xml`)) fail("/robots.txt", "Missing canonical sitemap declaration");
  const disallowed = [...robotsText.matchAll(/^Disallow:\s*(\S+)/gmi)].map(match => match[1]);
  for (const url of urls) {
    const path = new URL(url).pathname;
    if (disallowed.some(rule => rule === "/" || path.startsWith(rule))) fail(url, "Sitemap page blocked by robots.txt");
  }
  for (const path of ["/cart", "/login?next=/account", "/account", "/checkout/payment"]) {
    const response = await get(new URL(path, origin).href);
    if (!response.headers.get("x-robots-tag")?.includes("noindex")) fail(path, "Missing private-page noindex header");
    if (disallowed.some(rule => new URL(path, origin).pathname.startsWith(rule))) fail(path, "Robots block hides private-page noindex");
  }
  for (const path of ["/favicon.ico", "/fonts/Vazirmatn.woff2"]) {
    if ((await get(new URL(path, origin).href)).status !== 200) fail(path, "Asset is unavailable");
  }
  const hostChecks: object[] = [];
  if (origin.origin === canonical.origin && canonical.hostname === "lapiran.com") {
    for (const host of ["http://lapiran.com", "http://www.lapiran.com", "https://www.lapiran.com"]) {
      const response = await get(`${host}/about?utm_source=seo-audit`);
      const location = response.headers.get("location");
      hostChecks.push({ host, status: response.status, location });
      if (![301, 308].includes(response.status) || location !== `${canonical.origin}/about?utm_source=seo-audit`) fail(host, "Expected one permanent redirect preserving path/query to HTTPS apex (check hosting/DNS redirect settings)");
    }
  }
  console.log(JSON.stringify({ measuredAt: new Date().toISOString(), origin: origin.origin, canonicalOrigin: canonical.origin, sitemapUrlCount: urls.length, robots: robotsText, hostChecks, pages, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Audit failed"); process.exitCode = 1; });
