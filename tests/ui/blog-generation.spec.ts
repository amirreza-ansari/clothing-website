import { expect, test, type Page } from "@playwright/test";
import mongoose from "mongoose";
import { articleFixture, generationProduct } from "../fixtures/blog-generation";
import { validateGeneratedArticle } from "../../src/lib/blog/generation-contract";
import type { BlogGenerationRequest, BlogGenerationStatus } from "../../src/types/blog-generation";

const uri = process.env.BLOG_GENERATION_UI_MONGODB_URI;
test.describe("product article generation", () => {
  test.skip(!uri, "Requires an empty isolated local database");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;
  const categoryId = new mongoose.Types.ObjectId();
  let savedProductId = "";
  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    await connection.collection("categories").insertOne({ _id: categoryId, name: "لپ‌تاپ", slug: "generation-test-laptop", parentId: null, order: 0 });
  });
  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  }
  async function mockGeneration(page: Page, failFirst = false) {
    let calls = 0;
    let result: BlogGenerationStatus | null = null;
    let completed = false;
    await page.route("**/api/admin/blog/generations**", async (route) => {
      if (route.request().method() === "GET") {
        const generation = result && !completed ? { ...result, status: "running", draftId: undefined } : result;
        return route.fulfill({ json: { available: true, generation } });
      }
      const request = route.request().postDataJSON() as BlogGenerationRequest;
      calls++;
      const product = await connection.collection("products").findOne({ _id: new mongoose.Types.ObjectId(request.productId) });
      expect(product).toBeTruthy();
      expect(new Date(product!.updatedAt).toISOString()).toBe(request.productVersion);
      savedProductId = request.productId;
      if (failFirst && calls === 1) return route.fulfill({ json: { generation: { id: request.idempotencyKey, productId: request.productId, status: "failed", error: "پاسخ مدل معتبر نبود؛ دوباره تلاش کنید." } } });
      const snapshot = { ...generationProduct, id: request.productId, version: request.productVersion, name: product!.name, slug: product!.slug };
      const raw = articleFixture(snapshot);
      const { post } = validateGeneratedArticle(raw, snapshot, request, []);
      const now = new Date();
      const id = new mongoose.Types.ObjectId();
      const slug = `${post.slug}-${id}`;
      await connection.collection("blogposts").insertOne({ ...post, slug, slugs: [slug], _id: id, createdAt: now, updatedAt: now });
      await connection.collection("bloggenerations").insertOne({ _id: request.idempotencyKey as unknown as mongoose.Types.ObjectId,
        draftId: String(id), productId: request.productId, productVersion: request.productVersion, status: "completed", model: "test-writer",
        notes: request.notes, sources: request.sources, warnings: ["ادعاهای مقاله را پیش از انتشار بررسی کنید."] });
      result = { id: request.idempotencyKey, productId: request.productId, status: "completed", draftId: String(id) };
      // Match the real route: acknowledge before the worker finishes, then poll.
      await route.fulfill({ status: 202, json: { generation: { ...result, status: "running", draftId: undefined } } });
    });
    return () => { completed = true; };
  }
  test("save new product, retry without duplicate, review and publish rich article", async ({ page, browser }) => {
    test.setTimeout(60000);
    page.on("pageerror", (error) => console.error("Browser error:", error.message));
    expect((await page.request.get("/api/admin/blog/generations")).status()).toBe(401);
    expect((await page.request.post("/api/admin/blog/generations", { data: {} })).status()).toBe(401);
    await login(page);
    expect((await page.request.post("/api/admin/blog/generations", { headers: { Origin: "https://untrusted.example.com" }, data: {} })).status()).toBe(403);
    const completeGeneration = await mockGeneration(page, true);
    await page.goto("/admin/products/new");
    await page.getByLabel("نام محصول", { exact: true }).fill("لپ‌تاپ ساخت مقاله آزمایشی");
    await page.getByLabel("اسلاگ", { exact: true }).fill("generated-blog-product");
    await page.getByLabel("دسته‌بندی", { exact: true }).selectOption(String(categoryId));
    await page.getByLabel("برند", { exact: true }).selectOption("ASUS");
    await page.getByLabel("قیمت ثابت (تومان)", { exact: true }).fill("20000000");
    await page.getByLabel("موجودی", { exact: true }).fill("3");
    await page.getByLabel("گارانتی", { exact: true }).fill("۱۸ ماه");
    await page.getByRole("button", { name: /افزودن ویژگی/ }).click();
    await page.getByLabel("نام ویژگی ۱", { exact: true }).fill("رم");
    await page.getByLabel("مقدار ویژگی ۱", { exact: true }).fill("۱۶ گیگابایت");
    await page.getByRole("button", { name: /افزودن ویژگی/ }).click();
    await page.getByLabel("نام ویژگی ۲", { exact: true }).fill("حافظه");
    await page.getByLabel("مقدار ویژگی ۲", { exact: true }).fill("۵۱۲ گیگابایت");
    await page.getByRole("button", { name: "ساخت مقاله برای محصول", exact: true }).click();
    await page.getByLabel("راهنمای نگارش (اختیاری)").fill("برای دانشجویان");
    await page.getByRole("button", { name: "افزودن منبع", exact: true }).click();
    await page.getByLabel("عنوان منبع", { exact: true }).fill("مشخصات سازنده");
    await page.getByLabel("نشانی منبع", { exact: true }).fill("https://example.com/specs");
    await page.getByLabel("متن منبع", { exact: true }).fill("این محصول دارای حافظه رم ۱۶ گیگابایتی است.");
    await page.getByRole("button", { name: "ذخیره محصول و ساخت مقاله", exact: true }).click();
    await expect(page.getByText("پاسخ مدل معتبر نبود؛ دوباره تلاش کنید.", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/admin\/products\/new\?savedProduct=[a-f0-9]{24}$/);
    expect(await connection.collection("products").countDocuments()).toBe(1);
    const accepted = page.waitForResponse((response) => response.url().endsWith("/api/admin/blog/generations") && response.request().method() === "POST" && response.status() === 202);
    await page.getByRole("button", { name: "ذخیره و تلاش دوباره", exact: true }).click();
    await accepted;
    await expect(page.getByRole("region", { name: "ساخت مقاله برای محصول" }).getByRole("status")).toContainText("در حال نگارش مقاله");
    await page.reload();
    await expect(page.getByRole("region", { name: "ساخت مقاله برای محصول" }).getByRole("status")).toContainText("در حال ساخت مقاله");
    completeGeneration();
    await expect(page).toHaveURL(/admin\/blog\/[a-f0-9]{24}$/, { timeout: 20000 });
    expect(await connection.collection("products").countDocuments()).toBe(1);
    await expect(page.getByLabel("بازبینی مقاله هوش مصنوعی")).toContainText("جستجوی خودکار وب انجام نشده");
    const editor = page.getByRole("textbox", { name: "متن مقاله", exact: true });
    await expect(editor.locator("table")).toHaveCount(1);
    await expect(editor.locator("img").first()).toBeVisible();
    await page.getByText("تنظیمات موتورهای جستجو", { exact: true }).click();
    await expect(page.getByLabel("عنوان سئو (اختیاری)")).not.toHaveValue("");
    const slug = await page.getByLabel("نامک (نشانی مقاله)").inputValue();
    const publicContext = await browser.newContext({ baseURL: new URL(page.url()).origin });
    const publicPage = await publicContext.newPage();
    const sitemapBefore = await page.request.get("/sitemap.xml");
    expect(await sitemapBefore.text()).not.toContain(slug);
    await publicPage.goto(`/blog/${slug}`);
    await expect(publicPage.locator("meta[name='robots']").first()).toHaveAttribute("content", /noindex/);
    await page.getByLabel("عنوان مقاله", { exact: true }).fill("مقاله بازبینی‌شده محصول");
    await page.getByRole("button", { name: "ذخیره مقاله", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "مقاله ذخیره شد" })).toBeVisible();
    await expect(page.getByText("تغییرات ذخیره نشده", { exact: true })).toHaveCount(0);
    const preview = page.getByRole("link", { name: "پیش‌نمایش نسخه ذخیره‌شده" });
    const previewResponse = await page.request.get((await preview.getAttribute("href"))!);
    expect(previewResponse.ok()).toBeTruthy();
    await page.getByRole("button", { name: "انتشار اکنون", exact: true }).click();
    await expect(page.getByRole("link", { name: "مشاهده مقاله در سایت" })).toBeVisible();
    await publicPage.goto(`/blog/${slug}`);
    await expect(publicPage.getByRole("heading", { name: "مقاله بازبینی‌شده محصول", exact: true })).toBeVisible();
    await expect(publicPage.locator("meta[name='description']")).toHaveAttribute("content", rawDescription());
    await connection.collection("products").updateOne({ _id: new mongoose.Types.ObjectId(savedProductId) }, { $set: { price: 25000000 } });
    await publicPage.reload();
    await expect(publicPage.getByText("۲۵٬۰۰۰٬۰۰۰", { exact: false }).first()).toBeVisible();
    expect(await (await page.request.get("/sitemap.xml")).text()).toContain(slug);
    await publicContext.close();
  });
  test("mobile generation controls remain RTL and accessible", async ({ page }) => {
    await login(page);
    await mockGeneration(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/admin/products/${savedProductId}`);
    await page.getByRole("button", { name: "ساخت مقاله برای محصول", exact: true }).click();
    await page.getByRole("button", { name: "افزودن منبع", exact: true }).click();
    await expect(page.getByLabel("متن منبع", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
    await page.screenshot({ path: "/tmp/lamerd-blog-generation-mobile.png", fullPage: true });
  });
});
function rawDescription() { return articleFixture().seoDescription; }
