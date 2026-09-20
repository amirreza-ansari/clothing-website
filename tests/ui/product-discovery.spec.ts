import { expect, test } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.CATALOG_SEARCH_UI_TEST_MONGODB_URI;
test.describe("product discovery with a real catalog", () => {
  test.skip(!uri, "Requires a server using an empty isolated local catalog database");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;
  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    const categoryId = new mongoose.Types.ObjectId();
    const productId = new mongoose.Types.ObjectId();
    await connection.collection("categories").insertOne({ _id: categoryId, name: "لپ‌تاپ", slug: "laptop", parentId: null });
    await connection.collection("products").insertOne({
      _id: productId, name: "لپ‌تاپ ایسوس مدل ۱۲۳", slug: "discovery-laptop", brand: "ASUS", categoryId,
      price: 50000000, discountPercent: 10, stock: 3, reservedStock: 3, rating: 4.5,
      warranty: "۱۸ ماه گارانتی آزمایشی", images: ["/images/hero/laptop-2026.png"], colors: ["#9E9E9E"],
      specs: { cpu: "Intel Core i7", gpu: "RTX 4060", ram: 16, storage: "۵۱۲ گیگابایت SSD", screenSize: 15.6 },
    });
    await connection.db!.collection<{ _id: string; key: string; content: { blogMigratedAt: string } }>("sitecontents")
      .insertOne({ _id: "storefront", key: "storefront", content: { blogMigratedAt: new Date().toISOString() } });
    await connection.collection("blogposts").insertMany(["published", "draft"].map((status) => ({
      slug: `discovery-${status}`, slugs: [`discovery-${status}`], title: status === "published" ? "نقد و بررسی لپ‌تاپ ایسوس" : "مقاله خصوصی",
      sourceProductId: String(productId), status, publishAt: new Date(), author: "تحریریه لپ ایران", commentsEnabled: false,
      summary: "بررسی ویژگی‌ها و امکانات این محصول برای انتخاب آگاهانه‌تر.",
      cover: "/images/hero/laptop-2026.png", tags: [], body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "بررسی مشخصات این لپ‌تاپ و نکات پیش از خرید." }] }] },
    })));
  });
  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("Persian search opens the product and its published related article", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/products");
    await page.getByRole("combobox").fill("ايسوس 123");
    await expect(page.getByRole("option")).toContainText("لپ‌تاپ ایسوس مدل ۱۲۳");
    await page.getByRole("option").click();
    await expect(page).toHaveURL(/\/product\/discovery-laptop$/);
    await expect(page.getByText("در حال حاضر ناموجود")).toBeVisible();
    await expect(page.getByRole("button", { name: "ناموجود", exact: true }).first()).toBeDisabled();
    await expect(page.getByText("مقاله خصوصی")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "خاکستری" })).toBeVisible();
    await page.getByRole("link", { name: "پیش از خرید، نقد و بررسی این محصول را بخوانید" }).click();
    await expect(page.locator("#product-articles")).toBeInViewport();
    await page.locator("#product-articles").screenshot({ path: "/tmp/lamerd-related-articles.png" });
    await page.getByRole("link", { name: "ادامه مطلب: نقد و بررسی لپ‌تاپ ایسوس" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("نقد و بررسی لپ‌تاپ ایسوس");
  });

  test("actual result filtering and small-screen light/dark layouts", async ({ page }) => {
    const results = await page.request.get("/api/products?q=ايسوس%20123");
    expect((await results.json()).totalCount).toBe(1);
    const missing = await page.request.get("/api/products?q=not-present");
    expect((await missing.json()).totalCount).toBe(0);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("/product/discovery-laptop");
    for (const dark of [false, true]) {
      await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), dark);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const add = page.getByRole("button", { name: "ناموجود", exact: true }).last();
      await expect(add).toHaveCSS("color", "rgb(255, 255, 255)");
    }
    await page.screenshot({ path: "/tmp/lamerd-product-small-dark.png", fullPage: true });
    await page.goto("/category/laptop");
    await expect(page.getByRole("heading", { name: "لپ‌تاپ ایسوس مدل ۱۲۳" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
