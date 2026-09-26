import { expect, test } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.CATALOG_FILTERS_UI_TEST_MONGODB_URI;
test.describe("category navigation and product-driven filters", () => {
  test.skip(!uri, "Requires an isolated server and empty local database ending in _test");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;
  const parent = new mongoose.Types.ObjectId();
  const printer = new mongoose.Types.ObjectId();
  const laser = new mongoose.Types.ObjectId();
  const laptop = new mongoose.Types.ObjectId();
  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["127.0.0.1", "localhost"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    await connection.collection("categories").insertMany([
      { _id: parent, name: "لوازم جانبی", slug: "accessories", parentId: null },
      { _id: printer, name: "پرینتر", slug: "printer", parentId: parent },
      { _id: laser, name: "لیزری", slug: "چاپگر-لیزری", parentId: printer },
      { _id: laptop, name: "لپ‌تاپ", slug: "laptop", parentId: null },
    ].map((item) => ({ ...item, order: 0, updatedAt: new Date() })));
    const common = { stock: 5, reservedStock: 0, rating: 4, warranty: "گارانتی آزمایشی", images: [], pricing: { mode: "fixed" }, createdAt: new Date(), updatedAt: new Date(), discountPercent: 0 };
    await connection.collection("products").insertMany([
      { ...common, name: "پرینتر لیزری آزمایشی", slug: "laser-printer", brand: "HP", categoryId: laser, price: 150000000, discountPercent: 10, colors: ["#ABC123", "#abc123"], specs: { attributes: [{ label: "نوع چاپ", value: "لیزری" }, { label: "نوع اتصال", value: "USB, Wi-Fi" }] } },
      { ...common, name: "پرینتر جوهری آزمایشی", slug: "ink-printer", brand: "Canon", categoryId: printer, price: 2400000, colors: ["white"], specs: { attributes: [{ label: "نوع چاپ", value: "جوهری" }, { label: "نوع اتصال", value: "USB" }] } },
      { ...common, name: "محصول والد", slug: "parent-only", brand: "Other", categoryId: parent, price: 100, colors: ["red"], specs: { attributes: [{ label: "نوع چاپ", value: "USB, Wi-Fi" }, { label: "نوع اتصال", value: "لیزری" }] } },
      { ...common, name: "لپ‌تاپ آزمایشی", slug: "test-laptop", brand: "ASUS", categoryId: laptop, price: 70000000, colors: ["blue"], specs: { cpu: "Intel Core i7", gpu: "RTX 5060", ram: 24, storage: "1TB", screenSize: 16 } },
    ]);
    await connection.collection("brands").insertMany([
      { name: "HP", label: "اچ‌پی", slug: "hp", categoryIds: [parent], active: true, order: 0 },
      { name: "Canon", label: "کانن", slug: "canon", categoryIds: [printer], active: true, order: 1 },
    ]);
  });
  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach("page-state", { body: await page.locator("body").innerText(), contentType: "text/plain" });
      await page.screenshot({ path: "/tmp/lapiran-catalog-filter-failure.png", fullPage: true });
    }
  });
  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("real navbar links list direct and descendant printers without unrelated products", async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/products");
    await page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true }).hover();
    await page.getByRole("tab", { name: "لوازم جانبی", exact: true }).hover();
    await page.getByRole("tabpanel").getByRole("link", { name: "پرینتر", exact: true }).click();
    await expect(page).toHaveURL(/\/category\/printer$/);
    await expect(page.getByRole("heading", { name: "پرینتر لیزری آزمایشی" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "پرینتر جوهری آزمایشی" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "محصول والد" })).toHaveCount(0);
    await expect(page.locator("aside").getByRole("button", { name: "نوع چاپ", exact: true })).toBeVisible();
    await expect(page.locator("aside").getByRole("button", { name: "حافظه رم", exact: true })).toHaveCount(0);
    await page.goto(`/category/${encodeURIComponent("چاپگر-لیزری")}`);
    await expect(page.getByRole("heading", { name: "پرینتر لیزری آزمایشی" })).toBeVisible();
  });

  test("API filters preserve pairing, commas, price rounding, arbitrary colors and options across selections", async ({ request }) => {
    const query = async (params: URLSearchParams) => {
      const response = await request.get(`/api/products?${params}`);
      expect(response.ok()).toBeTruthy();
      return response.json();
    };
    const params = new URLSearchParams({ category: "printer" });
    let result = await query(params);
    expect(result.totalCount).toBe(2);
    expect(result.filterMeta.maxAvailablePrice).toBe(135000000);
    expect(result.filterMeta.colors).toEqual(expect.arrayContaining([expect.objectContaining({ value: "#abc123", count: 1 })]));
    expect(result.filterMeta.properties.map((facet: { key: string }) => facet.key)).not.toContain("spec:ram");
    params.append("filter.attribute:نوع اتصال", "USB, Wi-Fi");
    result = await query(params);
    expect(result.products.map((product: { slug: string }) => product.slug)).toEqual(["laser-printer"]);
    expect(result.filterMeta.availableBrands).toHaveLength(2);
    params.set("filter.attribute:نوع چاپ", "جوهری");
    expect((await query(params)).totalCount).toBe(0);
    params.append("filter.attribute:نوع چاپ", "لیزری");
    expect((await query(params)).totalCount).toBe(1);
    params.set("colors", "#aBc123");
    expect((await query(params)).totalCount).toBe(1);
    params.set("maxPrice", "134999999");
    expect((await query(params)).totalCount).toBe(0);
    const wrongPair = new URLSearchParams({ "filter.attribute:نوع چاپ": "لیزری", "filter.attribute:نوع اتصال": "USB, Wi-Fi" });
    expect((await query(wrongPair)).products.map((product: { slug: string }) => product.slug)).toEqual(["laser-printer"]);
    const laptops = await query(new URLSearchParams({ category: "laptop", "filter.spec:ram": "24", "filter.spec:screenSize": "16" }));
    expect(laptops.totalCount).toBe(1);
    expect((await query(new URLSearchParams({ category: "missing" }))).totalCount).toBe(0);
    // New product values appear without a filter migration or settings update.
    await connection.collection("products").updateOne({ slug: "ink-printer" }, { $set: { colors: ["#F012AB"], "specs.attributes": [{ label: "نوع چاپ", value: "جوهری" }, { label: "نوع اتصال", value: "USB" }, { label: "چاپ دورو", value: "دارد" }] } });
    result = await query(new URLSearchParams({ category: "printer" }));
    expect(result.filterMeta.colors.some((color: { value: string }) => color.value === "#f012ab")).toBe(true);
    expect(result.filterMeta.properties.some((facet: { key: string }) => facet.key === "attribute:چاپ دورو")).toBe(true);
  });

  test("desktop/mobile selections survive refresh, reset pagination and remain removable", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/category/printer?limit=1&page=2");
    const sidebar = page.locator("aside");
    await sidebar.getByRole("checkbox", { name: /USB, Wi-Fi/ }).click();
    await expect(page).not.toHaveURL(/page=2/);
    await expect(page.getByRole("heading", { name: "پرینتر لیزری آزمایشی" })).toBeVisible();
    await page.reload();
    await expect(sidebar.getByRole("checkbox", { name: /USB, Wi-Fi/ })).toBeChecked();
    await page.getByRole("button", { name: "حذف نوع اتصال: USB, Wi-Fi" }).click();
    await expect(page.getByRole("button", { name: "حذف نوع اتصال: USB, Wi-Fi" })).toHaveCount(0);
    await page.goto("/category/printer");
    await sidebar.getByRole("textbox", { name: "حداکثر قیمت", exact: true }).fill("۳۰۰۰۰۰۰");
    await sidebar.getByRole("textbox", { name: "حداکثر قیمت", exact: true }).press("Enter");
    await expect(page.getByRole("heading", { name: "پرینتر جوهری آزمایشی" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "پرینتر لیزری آزمایشی" })).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /^فیلترها/ }).click();
    const drawer = page.getByRole("dialog");
    await drawer.getByRole("button", { name: /پاک کردن/ }).click();
    await drawer.getByRole("checkbox", { name: /USB, Wi-Fi/ }).click();
    await expect(drawer.getByRole("checkbox", { name: /USB, Wi-Fi/ })).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test("admin saves manual filter order, labels, visibility and automatic discovery settings", async ({ page }) => {
    test.setTimeout(90000);
    expect((await page.request.get(`/api/admin/categories/${printer}/filters`)).status()).toBe(401);
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "بعداً", exact: true }).click();
    const category = page.locator(`details[data-mentor-record="${printer}"]`);
    await expect(category.locator("input[name=filterSettings]")).toHaveCount(1);
    await category.locator("summary").click();
    await expect(category).toHaveAttribute("open", "");
    await category.getByRole("button", { name: "دریافت ویژگی‌های محصولات" }).click();
    await expect(category.getByRole("status")).toContainText("ویژگی");
    await category.getByLabel("انتخاب ویژگی موجود").selectOption("attribute:نوع چاپ");
    await category.getByRole("button", { name: "افزودن", exact: true }).first().click();
    await category.getByRole("textbox", { name: "عنوان فیلتر 1", exact: true }).fill("روش چاپ");
    await category.getByRole("textbox", { name: "مقادیر فیلتر 1", exact: true }).fill("جوهری\nلیزری\nسوزنی");
    await category.getByLabel("نمایش خودکار ویژگی‌های جدید محصولات").uncheck();
    await category.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(category.getByRole("status").last()).toContainText("ذخیره شد");
    await page.goto("/category/printer");
    await expect(page.locator("aside").getByRole("button", { name: "روش چاپ", exact: true })).toBeVisible();
    await expect(page.locator("aside").getByRole("button", { name: "نوع اتصال", exact: true })).toHaveCount(0);
    await expect(page.locator("aside").getByRole("checkbox", { name: /سوزنی/ })).toBeVisible();
    const stored = await connection.collection("categories").findOne({ _id: printer });
    expect(stored?.filterSettings.rules[0].values).toEqual(["جوهری", "لیزری", "سوزنی"]);
    await page.goto(`/admin/products?category=printer`);
    await expect(page.getByRole("table").getByText("پرینتر لیزری آزمایشی", { exact: true })).toBeVisible();
    await expect(page.getByText("محصول والد", { exact: true })).toHaveCount(0);
  });
});
