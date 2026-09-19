import { expect, test, type Page } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.BLOG_PRODUCTS_TEST_MONGODB_URI;
const laptopId = new mongoose.Types.ObjectId();
const keyboardId = new mongoose.Types.ObjectId();
test.describe("blog product cards", () => {
  test.skip(!uri, "Requires an empty isolated local blog products database");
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
    await connection.collection("products").insertMany([
      {
        _id: laptopId,
        name: "لپ‌تاپ ایسوس آزمایشی",
        slug: "blog-test-laptop",
        brand: "ASUS",
        price: 50000000,
        discountPercent: 10,
        stock: 3,
        reservedStock: 1,
        images: ["/images/hero/laptop-2026.png"],
      },
      {
        _id: keyboardId,
        name: "کیبورد آزمایشی",
        slug: "blog-test-keyboard",
        brand: "ASUS",
        price: 1500000,
        discountPercent: 0,
        stock: 2,
        reservedStock: 2,
        images: [],
      },
    ]);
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
  test("search, insert, replace, undo, persist and render current catalog data", async ({
    page,
    browser,
    baseURL,
  }) => {
    expect(
      (await page.request.get("/api/admin/blog/products?q=ASUS")).status(),
    ).toBe(401);
    await login(page);
    const search = await page.request.get("/api/admin/blog/products?q=كيبورد");
    expect((await search.json()).products).toMatchObject([
      { id: String(keyboardId), stock: 0 },
    ]);
    expect(
      (await (await page.request.get("/api/admin/blog/products?q=.*")).json())
        .products,
    ).toEqual([]);
    expect(
      (await page.request.get("/api/admin/blog/products?id=invalid")).status(),
    ).toBe(400);
    await page.goto("/admin/blog/new");
    await page
      .getByLabel("عنوان مقاله", { exact: true })
      .fill("مقاله با کارت محصول");
    await page.getByLabel("نامک (نشانی مقاله)").fill("product-card-article");
    await page
      .getByLabel("خلاصه مقاله")
      .fill("معرفی محصولات پیشنهادی برای خوانندگان مقاله");
    const editor = page.getByRole("textbox", {
      name: "متن مقاله",
      exact: true,
    });
    await editor.fill("متن قبل از محصول");
    await editor.press("Control+End");
    await page.getByRole("button", { name: "کارت محصول", exact: true }).click();
    const picker = page.getByRole("group", { name: "انتخاب محصول" });
    const input = picker.getByRole("combobox");
    await expect(input).toBeFocused();
    await expect(
      page.getByRole("button", { name: "ذخیره مقاله", exact: true }),
    ).toBeDisabled();
    await input.fill("لپ تاپ");
    await expect(picker.getByRole("option")).toHaveCount(1);
    await input.press("Enter");
    const cards = editor.locator("[data-product-id]");
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText("لپ‌تاپ ایسوس آزمایشی");
    await expect(cards).toContainText("۴۵٬۰۰۰٬۰۰۰ تومان");
    await expect(page).toHaveURL(/admin\/blog\/new$/);
    await page.getByRole("button", { name: "واگرد", exact: true }).click();
    await expect(cards).toHaveCount(0);
    await page.getByRole("button", { name: "بازانجام", exact: true }).click();
    await expect(cards).toHaveCount(1);
    await cards.click();
    await page
      .getByRole("button", { name: "تغییر محصول", exact: true })
      .click();
    await input.fill("كيبورد");
    await picker.getByRole("option", { name: /کیبورد/ }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText("ناموجود");
    await cards.click();
    await page
      .getByRole("button", { name: "حذف کارت محصول", exact: true })
      .click();
    await expect(cards).toHaveCount(0);
    await page.getByRole("button", { name: "واگرد", exact: true }).click();
    await expect(cards).toHaveCount(1);
    await cards.click();
    await page
      .getByRole("button", { name: "تغییر محصول", exact: true })
      .click();
    await input.fill("ASUS");
    await expect(picker.getByRole("option")).toHaveCount(2);
    await picker.getByRole("option", { name: /لپ‌تاپ/ }).click();
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
    const editUrl = page.url();
    const saved = await connection
      .collection("blogposts")
      .findOne({ slug: "product-card-article" });
    expect(
      saved?.body.content.find(
        (n: { type: string }) => n.type === "productCard",
      ),
    ).toEqual({ type: "productCard", attrs: { productId: String(laptopId) } });
    await page.reload();
    await expect(cards).toContainText("لپ‌تاپ ایسوس آزمایشی");
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
    const preview = await page
      .getByRole("link", { name: "پیش‌نمایش نسخه ذخیره‌شده" })
      .getAttribute("href");
    await page.goto(preview!);
    await expect(page.locator(".blog-product-card")).toHaveAttribute(
      "href",
      "/product/blog-test-laptop",
    );
    await page.goto(editUrl);
    await page
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("published");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    const guest = await browser.newContext({ baseURL });
    const reader = await guest.newPage();
    await reader.goto("/blog/product-card-article");
    await expect(reader.locator(".blog-product-card")).toContainText(
      "۴۵٬۰۰۰٬۰۰۰ تومان",
    );
    await connection
      .collection("products")
      .updateOne(
        { _id: laptopId },
        { $set: { price: 60000000, slug: "updated-product" } },
      );
    await reader.reload();
    await expect(reader.locator(".blog-product-card")).toContainText(
      "۵۴٬۰۰۰٬۰۰۰ تومان",
    );
    await expect(reader.locator(".blog-product-card")).toHaveAttribute(
      "href",
      "/product/updated-product",
    );
    await reader.setViewportSize({ width: 390, height: 844 });
    await expect(reader.locator(".blog-product-card")).toBeVisible();
    expect(
      await reader.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    await reader.locator(".blog-product-card").screenshot({
      path: "/tmp/lamerd-blog-product-mobile.png",
    });
    await connection.collection("products").deleteOne({ _id: laptopId });
    await reader.reload();
    await expect(reader.locator(".blog-product-card")).toContainText(
      "دیگر در فروشگاه موجود نیست",
    );
    await expect(reader.locator("a.blog-product-card")).toHaveCount(0);
    await guest.close();
  });

  test("search cancels stale results, handles errors and Escape without submitting", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/new");
    await page.getByRole("button", { name: "کارت محصول", exact: true }).click();
    const picker = page.getByRole("group", { name: "انتخاب محصول" });
    const input = picker.getByRole("combobox");
    await input.fill("no-matching-product");
    await expect(picker.getByRole("status")).toContainText("محصولی پیدا نشد");
    let release: () => void = () => {};
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/admin/blog/products?q=slow", async (route) => {
      await waiting;
      await route.fulfill({
        json: {
          products: [
            {
              id: String(laptopId),
              name: "نتیجه قدیمی",
              slug: "old",
              image: "",
              price: 10,
              finalPrice: 10,
              stock: 1,
            },
          ],
        },
      });
    });
    const request = page.waitForRequest("**/api/admin/blog/products?q=slow");
    await input.fill("slow");
    await request;
    await input.fill("كيبورد");
    await expect(picker.getByRole("option")).toContainText("کیبورد");
    release();
    await expect(picker.getByRole("option")).toHaveCount(1);
    await expect(picker).not.toContainText("نتیجه قدیمی");
    await page.route("**/api/admin/blog/products?q=error", (route) =>
      route.fulfill({
        status: 503,
        json: { error: "دریافت محصولات انجام نشد." },
      }),
    );
    await input.fill("error");
    await expect(picker.getByRole("status")).toContainText("انجام نشد");
    await page.unroute("**/api/admin/blog/products?q=error");
    await picker.getByRole("button", { name: "تلاش دوباره" }).click();
    await expect(picker.getByRole("status")).toContainText("محصولی پیدا نشد");
    await input.press("Escape");
    await expect(picker).toHaveCount(0);
    await expect(page).toHaveURL(/admin\/blog\/new$/);
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
  });
});
