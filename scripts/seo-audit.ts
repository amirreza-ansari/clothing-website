/** Read-only public audit. No login, writes, analytics events, or indexing requests. */
import { chromium } from "@playwright/test";
import { load } from "cheerio";

async function main() {
  const origin = new URL(process.argv.find(arg => arg.startsWith("--origin="))?.slice(9) || "https://lapiran.com");
  if (!["https:", "http:"].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== "/") throw new Error("Pass an HTTP(S) origin without credentials or a path");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
  const results: object[] = [];
  try {
    const client = await browser.newContext();
    const productsResponse = await client.request.get(`${origin.origin}/api/products?limit=100`);
    const catalog = productsResponse.ok() ? await productsResponse.json() : { products: [], totalCount: null };
    const sitemap = await client.request.get(`${origin.origin}/sitemap.xml`);
    const robots = await client.request.get(`${origin.origin}/robots.txt`);
    const blog = await client.request.get(`${origin.origin}/blog`);
    const blogHtml = load(await blog.text());
    const article = blogHtml('a[href^="/blog/"]').first().attr("href");
    const categories = await client.request.get(`${origin.origin}/api/categories/tree`);
    const tree = categories.ok() ? await categories.json() : [];
    const paths = ["/", tree[0]?.slug ? `/category/${encodeURIComponent(tree[0].slug)}` : "/products",
      ...(catalog.products[0]?.slug ? [`/product/${encodeURIComponent(catalog.products[0].slug)}`] : []), article || "/blog"];
    for (const path of [...new Set<string>(paths)]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1 });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const metrics = { lcpMs: 0, cls: 0 };
        Object.assign(window, { __seoMetrics: metrics });
        new PerformanceObserver(list => { for (const entry of list.getEntries()) metrics.lcpMs = entry.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver(list => { for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) metrics.cls += shift.value;
        } }).observe({ type: "layout-shift", buffered: true });
      });
      const response = await page.goto(new URL(path, origin).href, { waitUntil: "load", timeout: 60000 });
      // A short observation window, not a claim about field Core Web Vitals.
      await page.waitForTimeout(2500);
      const raw = load(await response!.text());
      const metrics = await page.evaluate(() => {
        const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        return {
          ...(window as unknown as { __seoMetrics: object }).__seoMetrics,
          ttfbMs: navigation.responseStart - navigation.requestStart,
          domContentLoadedMs: navigation.domContentLoadedEventEnd,
          horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
          imageBytesTransferred: performance.getEntriesByType("resource").filter(r => (r as PerformanceResourceTiming).initiatorType === "img").reduce((sum, r) => sum + (r as PerformanceResourceTiming).transferSize, 0),
        };
      });
      const schemas = raw('script[type="application/ld+json"]').map((_, el) => {
        try { return JSON.parse(raw(el).text()); } catch { return { error: "invalid JSON-LD" }; }
      }).get();
      results.push({ path, status: response!.status(), title: await page.title(),
        canonical: await page.locator('link[rel="canonical"]').evaluateAll(nodes => nodes[0]?.getAttribute("href") || null),
        robots: await page.locator('meta[name="robots"]').evaluateAll(nodes => nodes.map(n => n.getAttribute("content"))),
        h1: await page.locator("h1").allTextContents(), rawProductLinks: raw('a[href^="/product/"]').length,
        rawCategoryLinks: raw('a[href^="/category/"]').length, imagesMissingAlt: await page.locator("img:not([alt])").count(),
        schemaTypes: schemas.flatMap(s => s["@graph"] ? s["@graph"].map((v: Record<string, unknown>) => v["@type"]) : [s["@type"] || s.error]), metrics,
      });
      await context.close();
    }
    console.log(JSON.stringify({ measuredAt: new Date().toISOString(), origin: origin.origin,
      methodology: "One unthrottled Chromium mobile-viewport sample per page, 2.5 second observation after load. Lab diagnostics only; no field INP or ranking measurement. Cross-origin transfer sizes may be unavailable.",
      productCount: catalog.totalCount, robots: await robots.text(), sitemapStatus: sitemap.status(), results,
    }, null, 2));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Audit failed"); process.exitCode = 1; });
