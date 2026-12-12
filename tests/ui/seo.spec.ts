import { expect, test } from "@playwright/test";
import mongoose from "mongoose";
import sharp from "sharp";
import { createHmac } from "node:crypto";
import { load } from "cheerio";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { defaultAboutPage } from "../../src/lib/about-content";

const uri = process.env.SEO_UI_TEST_MONGODB_URI;
test.describe("Persian SEO with an isolated catalog", () => {
  test.skip(!uri, "Requires an empty local SEO test database and server configured for it");
  test.describe.configure({ mode: "default" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;
  const rootId = new mongoose.Types.ObjectId();
  const childId = new mongoose.Types.ObjectId();
  const firstId = new mongoose.Types.ObjectId();
  const now = new Date();
  const legacySlugs = ["hp-omen-16-gaming-laptop hyper x", "surface-pro-9-core-i7-16gb-512gb-keyboard+pen", "آل این وان استوک dell optiplex مدل 7460 با پردازنده i5 نسل 8"];
  const homeSections = ["popular", "deals", "categories", "brands"].map(id => ({ id, title: id === "categories" ? "دسته‌بندی محصولات" : "محصولات منتخب", visible: true, limit: 4 }));

  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    await connection.collection("categories").insertMany([
      { _id: rootId, name: "لپ‌تاپ", slug: "laptop", parentId: null, description: "راهنمای انتخاب لپ‌تاپ آزمایشی", updatedAt: now },
      { _id: childId, name: "سرفیس", slug: "surface", parentId: rootId },
      { name: "دسته خالی", slug: "empty", parentId: null },
    ]);
    await connection.collection("products").insertMany(Array.from({ length: 18 }, (_, i) => ({
      _id: i === 0 ? firstId : new mongoose.Types.ObjectId(), name: `سرفیس آزمایشی ${i}`, slug: i === 0 ? "سرفیس+۹" : legacySlugs[i - 1] ?? `seo-product-${i}`,
      brand: "Microsoft", categoryId: childId, price: 100000 + i * 10000, discountPercent: 10,
      stock: 3, reservedStock: i === 0 ? 3 : 0, rating: 5 - i / 10,
      warranty: "گارانتی آزمایشی", images: ["/images/website-icon.png"], colors: [],
      specs: { cpu: "Core i5", gpu: "Intel", ram: 8, storage: "256GB SSD", screenSize: 13 },
      description: i === 0 ? "معرفی محصول آزمایشی" : "", seoTitle: i === 0 ? "خرید سرفیس آزمایشی | لپ ایران" : "",
      pricing: { mode: "fixed" }, updatedAt: now, createdAt: now,
    })));
    await connection.collection("reviews").insertMany([
      { productId: firstId, userId: new mongoose.Types.ObjectId(), rating: 4, comment: "دیدگاه منتشرشده", isApproved: true, createdAt: now },
      { productId: firstId, userId: new mongoose.Types.ObjectId(), rating: 1, comment: "دیدگاه خصوصی", isApproved: false, createdAt: now },
      { productId: firstId, userId: new mongoose.Types.ObjectId(), rating: 2, comment: "دیدگاه حذف‌شده", isApproved: true, isDeleted: true, createdAt: now },
    ]);
    await connection.db!.collection<{ _id: string; key: string; content: object }>("sitecontents").insertOne({
      _id: "storefront", key: "storefront", content: { storeName: "لپ ایران", description: "فروشگاه آزمایشی", phone: "09120000000", blogMigratedAt: now.toISOString(), sections: homeSections, pages: [{ ...defaultAboutPage }, { slug: "hidden-page", title: "مخفی", text: "مخفی", published: false }] },
    });
    await connection.collection("brands").insertMany([
      { name: "Microsoft", key: "microsoft", label: "مایکروسافت", active: true, showOnHome: true, categoryIds: [], order: 0 },
      { name: "EmptyBrand", key: "emptybrand", label: "برند خالی", active: true, categoryIds: [], order: 1 },
      { name: "HiddenBrand", key: "hiddenbrand", label: "برند غیرفعال", active: false, categoryIds: [], order: 2 },
    ]);
    await connection.collection("products").createIndex({ slugs: 1 }, { unique: true, sparse: true });
    await connection.collection("products").createIndex({ slug: 1 }, { unique: true });
    await connection.collection("blogposts").insertMany([
      { slug: "apple-macbook-neo-mhf-d4-buying-guide-6ab25fc39bf7ba581dbfc598", slugs: ["apple-macbook-neo-mhf-d4-buying-guide-6ab25fc39bf7ba581dbfc598"], title: "راهنمای مک‌بوک", status: "published", publishAt: now, body: { type: "doc", content: [] } },
      { slug: "public-post", slugs: ["public-post"], title: "راهنمای سرفیس", status: "published", publishAt: now, updatedAt: now, body: { type: "doc", content: [] } },
      { slug: "future-post", slugs: ["future-post"], title: "آینده", status: "scheduled", publishAt: new Date(now.getTime() + 86400000) },
    ]);
  });
  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("homepage identity and catalog links are readable without JavaScript", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveTitle("لپ ایران | فروشگاه لپ‌تاپ، سخت‌افزار و لوازم جانبی");
    await expect(page.locator("h1")).toContainText("لپ ایران");
    await expect(page.getByRole("navigation", { name: "دسته‌بندی‌های فروشگاه" }).getByRole("link", { name: "لپ‌تاپ", exact: true })).toHaveAttribute("href", "/category/laptop");
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() || "{}")["@graph"];
    expect(graph.find((v: { "@type": string }) => v["@type"] === "WebSite").alternateName).toContain("لپ‌ایران");
    expect(await page.locator('main a[href^="/product/"]').count()).toBeGreaterThan(0);
    await expect(page.locator('main a[href="/brand/microsoft"]').first()).toHaveCount(1);
    await page.goto("/category/laptop");
    await expect(page.getByRole("heading", { name: "سرفیس آزمایشی 0", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "بعدی", exact: true })).toHaveAttribute("href", "/category/laptop?page=2");
    await page.getByRole("link", { name: "بعدی", exact: true }).click();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://lapiran.com/category/laptop?page=2");
    await expect(page.getByRole("heading", { name: "سرفیس آزمایشی 17", exact: true })).toBeVisible();
    await context.close();
  });

  test("About content and metadata are complete without JavaScript", async ({ browser, baseURL, request }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    try {
      const page = await context.newPage();
      await page.goto("/about");
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(defaultAboutPage.title);
      await expect(page.locator("#our-story")).toBeVisible();
      await expect(page.locator("[data-about-stage] img")).toHaveJSProperty("complete", true);
      await expect(page.locator("[data-about-stage] canvas")).toHaveCount(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://lapiran.com/about");
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /فناوری وقتی ارزشمند است/);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://lapiran.com/images/about/social.png");
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
      const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() || "{}")["@graph"];
      expect(graph.map((node: { "@type": string }) => node["@type"])).toEqual(["AboutPage", "Organization", "BreadcrumbList"]);
      expect(graph[0].about["@id"]).toBe(graph[1]["@id"]);
      await expect(page.locator('footer a[href="/about"]')).toHaveCount(1);
      expect((await request.get("/images/about/social.png")).status()).toBe(200);
      await page.goto("/");
      await expect(page.locator("[data-about-preview]")).toBeVisible();
      await expect(page.locator('[data-about-preview] a')).toHaveAttribute("href", "/about");
      await expect(page.locator("[data-about-preview] img")).toHaveAttribute("src", /laptop\.webp/);
    } finally { await context.close(); }
  });

  test("About adapts to mobile and dark mode and respects motion preferences", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ["light", "dark"]) {
        await page.evaluate(value => document.documentElement.classList.toggle("dark", value === "dark"), theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px ${theme}`).toBe(true);
        await expect(page.locator("#about-title")).toBeVisible();
        expect(await page.locator("main").evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
        if (width === 390 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`about-${width}-${theme}.png`), fullPage: true });
      }
    }
    const scene = page.locator("[data-about-stage]");
    await expect(scene.locator("img")).toHaveCSS("opacity", "1");
    await expect(scene.locator("canvas")).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const canvas = scene.locator("canvas");
    await expect(canvas).toHaveCSS("opacity", "1");
    const frame = async () => sharp(await canvas.screenshot()).resize(96, 80).removeAlpha().raw().toBuffer();
    const opening = await frame();
    const difference = async () => {
      const pixels = await frame();
      return pixels.reduce((sum, pixel, index) => sum + Math.abs(opening[index] - pixel), 0) / pixels.length;
    };
    await page.locator('main a[href="#our-story"]').click();
    await expect(page.locator("#our-story")).toBeInViewport();
    await expect.poll(difference).toBeGreaterThan(10);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(difference).toBeLessThan(1);
    await canvas.hover({ position: { x: 70, y: 70 } });
    await expect.poll(difference).toBeGreaterThan(3);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(canvas).toHaveCount(0);
    await expect(scene.locator("img")).toHaveCSS("opacity", "1");
    expect(errors).toEqual([]);
  });

  test("About hands the opening to native scroll and keeps revealed text visible", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    const frame = page.locator("[data-about-stage] [data-frame]");
    await expect(frame.locator("canvas")).toBeAttached();
    await expect(frame).toHaveAttribute("data-opening", "");
    await page.locator("#our-story").evaluate(story => {
      const opening = story.previousElementSibling!.getBoundingClientRect();
      const header = document.querySelector("header")!.getBoundingClientRect();
      window.scrollBy(0, (opening.bottom + story.getBoundingClientRect().top - innerHeight - header.height) / 2);
    });
    await expect(frame).not.toHaveAttribute("data-opening", "");
    await expect.poll(async () => {
      const box = (await frame.boundingBox())!;
      return Math.abs(box.x + box.width / 2 - 720);
    }).toBeLessThan(55);
    await expect(page.locator("#about-title [data-line]")).toHaveCSS("opacity", "1");
    await page.locator("#our-values").evaluate(values => values.scrollIntoView());
    const lastValue = page.locator("#our-values li:last-child div");
    await expect(lastValue).toHaveCSS("opacity", "1");
    await page.locator("#closing-title").evaluate(title => title.scrollIntoView({ block: "center" }));
    const products = page.locator('main a[href="/products"]');
    await expect(products).toHaveCSS("opacity", "1");
    await products.hover();
    await expect(products.locator("svg")).toHaveCSS("translate", "-3px -3px");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(lastValue).toHaveCSS("opacity", "1");
    await expect(products).toHaveCSS("opacity", "1");
    await expect(frame).not.toHaveAttribute("data-opening", "");
  });

  test("About stays readable without WebGL and links to the store", async ({ page }) => {
    await page.addInitScript(() => {
      const nativeContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = new Proxy(nativeContext, {
        apply(target, canvas, args) {
          return args[0] === "webgl2" ? null : Reflect.apply(target, canvas, args);
        },
      });
    });
    await page.goto("/about");
    await expect(page.locator("[data-about-stage] canvas")).toHaveCount(0);
    await expect(page.locator("[data-about-stage] img")).toHaveJSProperty("naturalWidth", 1440);
    await page.locator('main a[href="#our-story"]').click();
    await expect(page.locator("#our-story p").first()).toHaveCSS("opacity", "1");
    await page.locator('main a[href="/products"]').focus();
    for (const path of ["/products", "/blog", "/support"]) {
      await expect(page.locator(`main a[href="${path}"]`)).toHaveCSS("opacity", "1");
    }
  });

  test("Mobile About rotates only on horizontal drags and keeps the chosen angle", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    try {
      const page = await context.newPage();
      await page.goto("/about");
      const laptop = page.getByRole("slider", { name: "زاویه چرخش لپ‌تاپ" });
      const stage = page.locator("[data-about-stage]");
      await expect(page.getByText("برای چرخاندن، به چپ یا راست بکشید")).toBeVisible();
      await expect(stage.locator("[data-opening]")).toHaveCount(0);
      const opening = (await page.locator('[data-chapter="opening"]').boundingBox())!;
      const visual = (await stage.boundingBox())!;
      expect(visual.y).toBeGreaterThanOrEqual(opening.y + opening.height);
      expect(visual.y + visual.height).toBeLessThanOrEqual((await page.locator("#our-story").boundingBox())!.y);

      const client = await context.newCDPSession(page);
      async function swipe(horizontal: number, vertical: number) {
        const box = (await laptop.boundingBox())!;
        const start = { x: box.x + box.width * (0.5 - horizontal / 2), y: box.y + box.height * (0.5 - vertical / 2) };
        await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [
          { x: start.x + box.width * horizontal, y: start.y + box.height * vertical },
        ] });
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      }

      const angle = async () => Number(await laptop.getAttribute("aria-valuenow"));
      const initial = await angle();
      const front = await laptop.screenshot();
      await swipe(0.5, 0);
      await expect.poll(angle).toBe((initial + 180) % 360);
      expect(await laptop.screenshot()).not.toEqual(front);
      await swipe(0.5, 0);
      await expect.poll(angle).toBe(initial);
      await swipe(-0.25, 0);
      const chosen = (initial + 270) % 360;
      await expect.poll(angle).toBe(chosen);
      expect(await page.evaluate(() => scrollY)).toBe(0);
      const scrolled = page.evaluate(() => new Promise<void>(resolve => {
        document.addEventListener("scrollend", () => resolve(), { once: true });
      }));
      await swipe(0, -0.45);
      await scrolled;
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40);
      await page.locator("#our-values").evaluate(section => section.scrollIntoView());
      await expect(stage).not.toBeInViewport();
      await page.setViewportSize({ width: 844, height: 390 });
      await stage.evaluate(element => element.scrollIntoView());
      await expect(laptop).toBeInViewport({ ratio: 0.98 });
      await expect(laptop).toHaveAttribute("aria-valuenow", String(chosen));
      await laptop.press("ArrowRight");
      await expect.poll(angle).toBe((chosen + 15) % 360);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(stage.locator("canvas")).toHaveCount(0);
      await expect(stage.locator("img")).toHaveCSS("opacity", "1");
      await expect(page.getByText("برای چرخاندن، به چپ یا راست بکشید")).toBeHidden();
    } finally { await context.close(); }
  });

  test("Mobile About releases the scene on navigation and keeps the homepage static", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/about");
    await expect(page.locator("[data-about-stage] canvas")).toHaveCSS("opacity", "1");
    await page.locator('main a[href="#our-story"]').click();
    await expect(page.locator("#story-title")).toBeInViewport();
    const stage = await page.locator("[data-about-stage]").boundingBox();
    const title = await page.locator("#story-title").boundingBox();
    expect(title!.y).toBeGreaterThanOrEqual(stage!.y + stage!.height);
    await page.locator('header a[href="/"]').first().click();
    await expect(page.locator("[data-about-preview] img")).toBeVisible();
    await expect(page.locator("main canvas")).toHaveCount(0);
  });

  test("About publishing and homepage visibility remain independent", async ({ page, request }) => {
    const store = connection.collection("sitecontents");
    try {
      await store.updateOne({ key: "storefront" }, { $set: { "content.sections": [{ id: "about", title: "معرفی", visible: false, limit: 1 }] } });
      await page.goto("/");
      await expect(page.locator("[data-about-preview]")).toHaveCount(0);
      expect((await request.get("/about")).status()).toBe(200);
      await store.updateOne({ key: "storefront" }, { $set: { "content.pages.0.published": false } });
      expect((await request.get("/about", { headers: { "User-Agent": "Twitterbot" } })).status()).toBe(404);
      const sitemap = load(await (await request.get("/sitemap.xml")).text(), { xmlMode: true });
      expect(sitemap("loc").map((_, el) => sitemap(el).text()).get()).not.toContain("https://lapiran.com/about");
      await page.goto("/");
      await expect(page.locator("[data-about-preview]")).toHaveCount(0);
      await expect(page.locator('footer a[href="/about"]')).toHaveCount(0);
    } finally {
      await store.updateOne({ key: "storefront" }, { $set: { "content.pages.0.published": true, "content.sections": homeSections } });
    }
  });

  test("product markup matches payable price, stock and approved reviews", async ({ page }) => {
    const response = await page.goto(`/product/${encodeURIComponent("سرفیس+۹")}`);
    expect(response?.status()).toBe(200);
    expect(await response!.text()).toContain("معرفی محصول آزمایشی");
    // Torob must find the same stable ID as the API without running JavaScript.
    const html = load(await response!.text());
    expect(html('head meta[name="product_id"]').attr("content")).toBe(String(firstId));
    await expect(page.locator('meta[name="product_id"]')).toHaveAttribute("content", String(firstId));
    await expect(page).toHaveTitle("خرید سرفیس آزمایشی | لپ ایران");
    await expect(page.getByText("معرفی محصول آزمایشی", { exact: true })).toBeVisible();
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() || "{}");
    expect(data.offers.price).toBe(900000);
    expect(data.offers.priceCurrency).toBe("IRR");
    expect(data.offers.availability).toContain("OutOfStock");
    expect(data.aggregateRating).toMatchObject({ reviewCount: 1, ratingValue: 4 });
    await expect(page.getByText("دیدگاه خصوصی", { exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 360, height: 780 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("search and sorting still navigate; results are noindex", async ({ page }) => {
    await page.goto("/products");
    await page.getByRole("button", { name: "گران‌ترین", exact: true }).click();
    await expect(page).toHaveURL(/sort=expensive/);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
    await expect(page.locator('main h3').first()).toContainText("سرفیس آزمایشی 17");
    await page.goto("/products?q=not-present");
    await expect(page.getByText("کالایی با این مشخصات یافت نشد")).toBeVisible();
    await page.goto("/category/empty");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  });

  test("missing products and invalid pagination return 404 to non-streaming crawlers", async ({ request }) => {
    for (const path of ["/product/no-such-product", "/category/no-such-category", "/products?page=9999", "/category/laptop?page=0", "/products?page=1&page=2", "/blog?page=9999"]) {
      const response = await request.get(path, { headers: { "User-Agent": "Twitterbot" } });
      expect(response.status(), path).toBe(404);
    }
  });

  test("sitemap includes populated ancestors and excludes empty/unpublished/private pages", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();
    const $ = load(xml, { xmlMode: true });
    const urls = $("loc").map((_, el) => $(el).text()).get();
    expect(urls).toContain("https://lapiran.com/category/laptop");
    expect(urls).toContain("https://lapiran.com/category/surface");
    expect(urls).toContain("https://lapiran.com/about");
    expect(urls).toContain("https://lapiran.com/blog/public-post");
    for (const part of ["empty", "future-post", "hidden-page", "/admin", "?sort="]) expect(xml).not.toContain(part);
    expect(urls.filter(url => url.includes("/product/"))).toHaveLength(18);
    expect((await request.get("/sitemaps/9999.xml")).status()).toBe(404);
  });

  test("every sitemap URL has one canonical, is indexable and returns 200", async ({ request }) => {
    const $ = load(await (await request.get("/sitemap.xml")).text(), { xmlMode: true });
    const urls = $("loc").map((_, el) => $(el).text()).get();
    for (const slug of ["سرفیس+۹", ...legacySlugs]) expect(urls).toContain(`https://lapiran.com/product/${encodeURIComponent(slug)}`);
    expect(urls).toContain("https://lapiran.com/brand/microsoft");
    expect(urls).toContain("https://lapiran.com/deals");
    expect(urls).not.toContain("https://lapiran.com/brand/emptybrand");
    expect(urls).not.toContain("https://lapiran.com/brand/hiddenbrand");
    for (const url of urls) {
      const response = await request.get(new URL(url).pathname, { maxRedirects: 0 });
      expect(response.status(), url).toBe(200);
      const html = load(await response.text());
      expect(html('head link[rel="canonical"]'), url).toHaveLength(1);
      expect(new URL(html('head link[rel="canonical"]').attr("href")!).href, url).toBe(new URL(url).href);
      expect(`${response.headers()["x-robots-tag"] || ""} ${html('meta[name="robots"]').attr("content") || ""}`, url).not.toContain("noindex");
    }
  });

  test("known malformed product URLs and the removed MacBook URL redirect once", async ({ request }) => {
    const malformed = ["hp-omen-16-gaming-laptop-hyper-x", "surface-pro-9-core-i7-16gb-512gb-keyboard-pen", "آل-این-وان-استوک-dell-optiplex-مدل-7460-با-پردازنده-i5-نسل-8"];
    for (let i = 0; i < malformed.length; i++) {
      const response = await request.get(`/product/${encodeURIComponent(malformed[i])}`, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      const target = new URL(response.headers().location, response.url());
      expect(decodeURIComponent(target.pathname)).toBe(`/product/${legacySlugs[i]}`);
      expect((await request.get(target.href, { maxRedirects: 0 })).status()).toBe(200);
    }
    const macbook = await request.get("/product/apple-macbook-neo-mhf-d4", { maxRedirects: 0 });
    expect(macbook.status()).toBe(308);
    expect(macbook.headers().location).toContain("/blog/apple-macbook-neo-mhf-d4-buying-guide-");
    expect((await request.get(macbook.headers().location)).status()).toBe(200);
  });

  test("private pages expose noindex; facets stay excluded; assets remain accessible", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    for (const path of ["/cart", "/login", "/signup", "/account", "/favorites", "/checkout"]) expect(robots).not.toContain(`Disallow: ${path}`);
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Disallow: /api/");
    for (const path of ["/cart", "/login?next=/account", "/signup", "/favorites", "/account", "/checkout/payment"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.headers()["x-robots-tag"], path).toContain("noindex");
    }
    for (const path of ["/products?brands=microsoft", "/blog?tag=surface", "/brand/emptybrand", "/brand/microsoft?sort=cheapest"]) {
      const response = await request.get(path);
      const html = load(await response.text());
      expect(html('meta[name="robots"]').attr("content"), path).toBe("noindex, follow");
      expect(html('link[rel="canonical"]'), path).toHaveLength(1);
    }
    for (const path of ["/favicon.ico", "/fonts/Vazirmatn.woff2"]) expect((await request.get(path)).status()).toBe(200);
    for (const path of ["/brand/missing", "/brand/hiddenbrand", "/brand/microsoft?page=9999", "/deals?page=9999"]) expect((await request.get(path)).status()).toBe(404);
  });

  test("brand and deals catalogs render without JavaScript and preserve their scope", async ({ browser, baseURL, request }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    try {
      const page = await context.newPage();
      for (const path of ["/brand/microsoft", "/deals"]) {
        await page.goto(path);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
        expect(await page.locator('main a[href^="/product/"]').count()).toBeGreaterThan(0);
        const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent() || "{}")["@graph"];
        expect(graph.map((node: { "@type": string }) => node["@type"])).toContain("ItemList");
      }
      await page.goto("/deals");
      await expect(page.getByRole("button", { name: "بیشترین تخفیف", exact: true })).toHaveAttribute("aria-pressed", "true");
      const response = await request.get("/brand/microsoft?brands=another-brand");
      expect((await response.text())).toContain("سرفیس آزمایشی");
      const redirect = await request.get("/brand/Microsoft?utm_source=test", { maxRedirects: 0 });
      expect(redirect.status()).toBe(308);
    } finally { await context.close(); }
  });

  test("the public indexing audit passes against the isolated production server", async ({ baseURL }) => {
    const { stdout } = await promisify(execFile)(process.execPath, ["--import", "tsx", "scripts/seo-indexing-audit.ts", `--origin=${baseURL}`, "--canonical-origin=https://lapiran.com"], { timeout: 60000, maxBuffer: 2_000_000 });
    const audit = JSON.parse(stdout);
    expect(audit.failures).toEqual([]);
    expect(audit.sitemapUrlCount).toBeGreaterThan(18);
  });

  test("legacy guide fallback respects removal and never overrides a restored product", async ({ request }) => {
    const guideSlug = "apple-macbook-neo-mhf-d4-buying-guide-6ab25fc39bf7ba581dbfc598";
    const products = connection.collection("products");
    const posts = connection.collection("blogposts");
    const restoredId = new mongoose.Types.ObjectId();
    try {
      await posts.updateOne({ slug: guideSlug }, { $set: { status: "draft" } });
      expect((await request.get("/product/apple-macbook-neo-mhf-d4", { maxRedirects: 0 })).status()).toBe(404);
      const original = await products.findOne({ _id: firstId });
      await products.insertOne({ ...original, _id: restoredId, slugs: ["apple-macbook-neo-mhf-d4"], slug: "apple-macbook-neo-mhf-d4" });
      expect((await request.get("/product/apple-macbook-neo-mhf-d4", { maxRedirects: 0 })).status()).toBe(200);
    } finally {
      await products.deleteOne({ _id: restoredId });
      await posts.updateOne({ slug: guideSlug }, { $set: { status: "published" } });
    }
  });

  test("sitemap automatically partitions without dropping products", async ({ request }) => {
    await connection.collection("products").insertMany(Array.from({ length: 5001 }, (_, i) => ({ slug: `sitemap-bulk-${i}`, categoryId: childId, seoTestBulk: true })));
    try {
      const index = load(await (await request.get("/sitemap.xml")).text(), { xmlMode: true });
      expect(index("sitemapindex")).toHaveLength(1);
      const urls: string[] = [];
      for (const path of index("loc").map((_, el) => new URL(index(el).text()).pathname).get()) {
        const xml = load(await (await request.get(path)).text(), { xmlMode: true });
        expect(xml("url").length).toBeLessThanOrEqual(5000);
        urls.push(...xml("loc").map((_, el) => xml(el).text()).get());
      }
      expect(new Set(urls).size).toBe(urls.length);
      expect(urls.filter(url => url.includes("/product/"))).toHaveLength(5019);
    } finally { await connection.collection("products").deleteMany({ seoTestBulk: true }); }
  });

  test("server-rendered favorites stay isolated per visitor and still toggle", async ({ browser, baseURL }) => {
    const userId = new mongoose.Types.ObjectId();
    await connection.collection("users").insertOne({ _id: userId, name: "کاربر آزمایشی", mobileNumber: "09120000000", favoriteProductIds: [firstId], isBlocked: false });
    const issued = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(JSON.stringify({ v: 1, sub: String(userId), iat: issued, exp: issued + 3600, nonce: "seo-test" })).toString("base64url");
    const signature = createHmac("sha256", process.env.AUTH_SECRET!).update(`user:${payload}`).digest("base64url");
    const member = await browser.newContext({ baseURL });
    const guest = await browser.newContext({ baseURL });
    try {
      await member.addCookies([{ name: "lamerd_user_session", value: `${payload}.${signature}`, url: baseURL! }]);
      const signedIn = await member.newPage();
      await signedIn.goto("/products");
      const memberCard = signedIn.locator("main article").filter({ has: signedIn.getByRole("heading", { name: "سرفیس آزمایشی 0", exact: true }) });
      await expect(memberCard.getByRole("button", { name: "حذف از علاقه‌مندی‌ها" })).toBeVisible();
      const anonymous = await guest.newPage();
      await anonymous.goto("/products");
      const guestCard = anonymous.locator("main article").filter({ has: anonymous.getByRole("heading", { name: "سرفیس آزمایشی 0", exact: true }) });
      await expect(guestCard.getByRole("button", { name: "افزودن به علاقه‌مندی‌ها" })).toBeVisible();
      await memberCard.getByRole("button", { name: "حذف از علاقه‌مندی‌ها" }).click();
      await expect(memberCard.getByRole("button", { name: "افزودن به علاقه‌مندی‌ها" })).toBeVisible();
      await signedIn.reload();
      await expect(memberCard.getByRole("button", { name: "افزودن به علاقه‌مندی‌ها" })).toBeVisible();
    } finally { await member.close(); await guest.close(); }
  });

  test("admin About edits update the page, preview and metadata", async ({ page }) => {
    test.skip(!process.env.SEO_UI_ADMIN_PASSWORD, "Requires matching test-only admin credentials");
    try {
      await page.goto("/admin/login");
      await page.getByLabel("رمز عبور").fill(process.env.SEO_UI_ADMIN_PASSWORD!);
      await page.getByRole("button", { name: "ورود به داشبورد", exact: true }).click();
      await expect(page).toHaveURL(/\/admin\/overview$/);
      await page.goto("/admin/content");
      await page.getByRole("tab", { name: "صفحات", exact: true }).click();
      const panel = page.locator("#panel-pages");
      const about = panel.locator(".admin-panel").first();
      await expect(about.getByLabel("نامک", { exact: true })).toHaveValue("about");
      await about.getByLabel("عنوان", { exact: true }).fill("آشنایی با فروشگاه لپ ایران");
      await about.getByRole("textbox", { name: /^متن صفحه/ }).fill("معرفی ویرایش‌شده فروشگاه.\n\nداستان ویرایش‌شده فروشگاه.");
      await panel.getByRole("button", { name: "ذخیره و انتشار تغییرات", exact: true }).click();
      await expect(panel.getByRole("status")).toContainText("تغییرات ذخیره");
      await page.reload();
      await page.getByRole("tab", { name: "صفحات", exact: true }).click();
      await expect(page.locator("#panel-pages").getByLabel("عنوان", { exact: true }).first()).toHaveValue("آشنایی با فروشگاه لپ ایران");
      await page.goto("/about");
      await expect(page.locator("h1")).toHaveText("آشنایی با فروشگاه لپ ایران");
      await expect(page.locator("#our-story")).toContainText("داستان ویرایش‌شده فروشگاه.");
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "معرفی ویرایش‌شده فروشگاه.");
      await page.goto("/");
      await expect(page.locator("[data-about-preview]")).toContainText("معرفی ویرایش‌شده فروشگاه.");
    } finally {
      await connection.collection("sitecontents").updateOne({ key: "storefront" }, { $set: { "content.pages.0": { ...defaultAboutPage } } });
    }
  });

  test("admin product SEO fields persist across save and reload", async ({ page }) => {
    test.skip(!process.env.SEO_UI_ADMIN_PASSWORD, "Requires matching test-only admin credentials");
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.SEO_UI_ADMIN_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/overview$/);
    await page.goto(`/admin/products/${firstId}`);
    await expect(page.locator("#description")).toHaveCount(1);
    await expect(page.locator("#description")).toHaveValue("معرفی محصول آزمایشی");
    await page.locator("#seoTitle").fill("عنوان ویرایش‌شده | لپ ایران");
    await page.locator("#seoDescription").fill("توضیح ویرایش‌شده محصول");
    const savedResponse = page.waitForResponse(response => response.url().endsWith(`/api/admin/products/${firstId}`) && response.request().method() === "PATCH");
    await page.getByRole("button", { name: "به‌روزرسانی محصول", exact: true }).click();
    const saved = await savedResponse;
    expect(saved.status(), await saved.text()).toBe(200);
    await page.reload();
    await expect(page.locator("#seoTitle")).toHaveCount(1);
    await expect(page.locator("#seoTitle")).toHaveValue("عنوان ویرایش‌شده | لپ ایران");
    await page.goto(`/product/${encodeURIComponent("سرفیس+۹")}`);
    await expect(page).toHaveTitle("عنوان ویرایش‌شده | لپ ایران");
  });
  test("renaming a product preserves all old links and reserves aliases", async ({ page, request }) => {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.SEO_UI_ADMIN_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/overview$/);
    const endpoint = `/api/admin/products/${firstId}`;
    // Chromium accepts secure localhost cookies; APIRequestContext needs them explicitly over HTTP.
    const headers = { Cookie: (await page.context().cookies()).map(cookie => `${cookie.name}=${cookie.value}`).join("; ") };
    const currentResponse = await page.request.get(endpoint, { headers });
    expect(currentResponse.status()).toBe(200);
    const current = (await currentResponse.json()).product;
    const input = { ...current, fixedPrice: current.price };
    for (const slug of ["renamed-surface", "renamed-surface-again"]) {
      const saved = await page.request.patch(endpoint, { headers, data: { ...input, slug } });
      expect(saved.status(), await saved.text()).toBe(200);
    }
    for (const slug of ["سرفیس+۹", "renamed-surface"]) {
      const redirect = await request.get(`/product/${encodeURIComponent(slug)}`, { maxRedirects: 0 });
      expect(redirect.status()).toBe(308);
      expect(redirect.headers().location).toBe("/product/renamed-surface-again");
    }
    const conflict = await page.request.post("/api/admin/products", { headers, data: { ...input, slug: "renamed-surface" } });
    expect(conflict.status()).toBe(409);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/product/renamed-surface-again");
    expect(sitemap).not.toContain(`/product/${encodeURIComponent("سرفیس+۹")}`);

    // Renaming a product to the previously malformed sitemap URL must not loop.
    const omen = await connection.collection("products").findOne({ slug: legacySlugs[0] });
    const omenEndpoint = `/api/admin/products/${omen!._id}`;
    const omenInput = (await (await page.request.get(omenEndpoint, { headers })).json()).product;
    const renamed = await page.request.patch(omenEndpoint, { headers, data: { ...omenInput, fixedPrice: omenInput.price, slug: "hp-omen-16-gaming-laptop-hyper-x" } });
    expect(renamed.status()).toBe(200);
    expect((await request.get("/product/hp-omen-16-gaming-laptop-hyper-x", { maxRedirects: 0 })).status()).toBe(200);
    const old = await request.get(`/product/${encodeURIComponent(legacySlugs[0])}`, { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(old.headers().location).toBe("/product/hp-omen-16-gaming-laptop-hyper-x");
  });
});
