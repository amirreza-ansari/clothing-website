import { expect, test } from "@playwright/test";
import mongoose from "mongoose";
import { createHmac } from "node:crypto";
import { load } from "cheerio";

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
      _id: i === 0 ? firstId : new mongoose.Types.ObjectId(), name: `سرفیس آزمایشی ${i}`, slug: i === 0 ? "سرفیس+۹" : `seo-product-${i}`,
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
      _id: "storefront", key: "storefront", content: { storeName: "لپ ایران", description: "فروشگاه آزمایشی", blogMigratedAt: now.toISOString(), sections: [], pages: [{ slug: "about", title: "درباره لپ ایران", text: "معرفی فروشگاه", published: true }, { slug: "hidden-page", title: "مخفی", text: "مخفی", published: false }] },
    });
    await connection.collection("blogposts").insertMany([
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
    expect(graph.find((v: { "@type": string }) => v["@type"] === "WebSite").alternateName).toBe("لپ‌ایران");
    await page.goto("/category/laptop");
    await expect(page.getByRole("heading", { name: "سرفیس آزمایشی 0", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "بعدی", exact: true })).toHaveAttribute("href", "/category/laptop?page=2");
    await page.getByRole("link", { name: "بعدی", exact: true }).click();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://lapiran.com/category/laptop?page=2");
    await expect(page.getByRole("heading", { name: "سرفیس آزمایشی 17", exact: true })).toBeVisible();
    await context.close();
  });

  test("product markup matches payable price, stock and approved reviews", async ({ page }) => {
    const response = await page.goto(`/product/${encodeURIComponent("سرفیس+۹")}`);
    expect(response?.status()).toBe(200);
    expect(await response!.text()).toContain("معرفی محصول آزمایشی");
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
});
