import { expect, test, type Page } from "@playwright/test";
import mongoose from "mongoose";
import { scryptSync } from "node:crypto";
import { defaultSiteContent } from "../../src/lib/site-defaults";

const uri = process.env.COMMERCE_UI_TEST_MONGODB_URI;
const password = "Commerce-test-password-2026";
const productId = new mongoose.Types.ObjectId();
const productPath = "/product/commerce-test-laptop";
const comment = "دیدگاه آزمایشی که فقط پس از تأیید مدیر باید منتشر شود.";

async function loginCustomer(page: Page) {
  await page.goto("/login");
  await page.getByLabel("شماره موبایل", { exact: true }).fill("09123456789");
  await page.getByLabel("رمز عبور", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function loginAdmin(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور مدیر", { exact: true }).fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
}

test.describe("coupons and moderated product reviews", () => {
  test.skip(!uri, "Requires a server using an empty isolated local commerce database");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;

  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["127.0.0.1", "localhost"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    const categoryId = new mongoose.Types.ObjectId();
    await connection.collection("categories").insertOne({ _id: categoryId, name: "لپ‌تاپ", slug: "laptop", parentId: null });
    await connection.collection("products").insertOne({
      _id: productId, name: "لپ‌تاپ آزمایشی تخفیف و دیدگاه", slug: "commerce-test-laptop", brand: "ASUS", categoryId,
      price: 10000000, discountPercent: 10, stock: 10, reservedStock: 0, rating: 0,
      warranty: "گارانتی آزمایشی", images: [], colors: [], specs: {},
    });
    const salt = "commerce-test-salt";
    await connection.collection("users").insertOne({
      name: "کاربر آزمایشی", mobileNumber: "09123456789", isBlocked: false,
      passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`, addresses: [],
    });
    await connection.db!.collection<{ _id: string; key: string; content: unknown }>("sitecontents").insertOne({
      _id: "storefront", key: "storefront", content: { ...defaultSiteContent, blogMigratedAt: new Date().toISOString() },
    });
  });

  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("requires sign-in, submits once, and keeps the pending review private", async ({ page, browser }) => {
    await page.goto(productPath);
    const section = page.locator("#product-reviews");
    await expect(section.getByRole("link", { name: "وارد حساب کاربری شوید" })).toBeVisible();
    await expect(section.getByRole("button", { name: "ثبت دیدگاه", exact: true })).toHaveCount(0);
    await loginCustomer(page);
    await page.goto(productPath);
    await section.getByLabel("۵ ستاره").check();
    await section.getByLabel("متن دیدگاه").fill(comment);
    await section.getByRole("button", { name: "ثبت دیدگاه", exact: true }).click();
    await expect(section.getByRole("status")).toContainText("در انتظار تأیید");
    await page.reload();
    await expect(section.getByRole("button", { name: "ثبت دیدگاه", exact: true })).toHaveCount(0);
    const stored = await connection.collection("reviews").findOne({ productId });
    expect(stored?.isApproved).toBe(false);
    expect(await connection.collection("reviews").countDocuments({ productId })).toBe(1);
    const visitor = await browser.newPage({ baseURL: new URL(page.url()).origin });
    try {
      await visitor.goto(new URL(productPath, page.url()).href);
      await expect(visitor.getByText(comment, { exact: true })).toHaveCount(0);
      await expect(visitor.locator("#product-reviews")).toContainText("۰ نظر");
    } finally { await visitor.close(); }
  });

  test("administrator approves publication and can withdraw it without permitting another review", async ({ page, browser }) => {
    await loginAdmin(page);
    await page.goto("/admin/reviews?status=pending");
    const review = page.locator("article").filter({ hasText: comment });
    await review.getByRole("button", { name: "تأیید و نمایش", exact: true }).click();
    await expect(review).toHaveCount(0);
    const visitor = await browser.newPage({ baseURL: new URL(page.url()).origin });
    try {
      await visitor.goto(new URL(productPath, page.url()).href);
      await expect(visitor.getByText(comment, { exact: true })).toBeVisible();
      await expect(visitor.locator("#product-reviews")).toContainText("۱ نظر");
      await page.goto("/admin/reviews?status=approved");
      await review.getByRole("button", { name: "لغو تأیید", exact: true }).click();
      await expect(review).toHaveCount(0);
      await visitor.reload();
      await expect(visitor.getByText(comment, { exact: true })).toHaveCount(0);
      await loginCustomer(visitor);
      await visitor.goto(new URL(productPath, page.url()).href);
      await expect(visitor.locator("#product-reviews").getByRole("status")).toContainText("تأیید نشد");
      await expect(visitor.getByRole("button", { name: "ثبت دیدگاه", exact: true })).toHaveCount(0);
    } finally { await visitor.close(); }
  });

  test("admin creates and edits coupons with validation and protected access", async ({ page }) => {
    await page.goto("/admin/coupons");
    await expect(page).toHaveURL(/admin\/login/);
    await loginAdmin(page);
    await page.getByRole("link", { name: "تخفیف‌ها", exact: true }).click();
    const form = page.locator("form").filter({ has: page.getByRole("button", { name: "ساخت کد تخفیف", exact: true }) });
    await form.getByLabel("کد تخفیف", { exact: true }).fill("sale10");
    await form.getByLabel("مقدار تخفیف (درصد یا تومان)").fill("101");
    await form.getByRole("button", { name: "ساخت کد تخفیف", exact: true }).click();
    await expect(form.getByRole("alert")).toBeVisible();
    await expect(form.getByLabel("کد تخفیف", { exact: true })).toHaveValue("sale10");
    await form.getByLabel("مقدار تخفیف (درصد یا تومان)").fill("10");
    await form.getByLabel("حداقل خرید پس از تخفیف کالا (تومان)").fill("1000000");
    await form.getByLabel("سقف تخفیف (تومان، اختیاری)").fill("500000");
    await form.getByLabel("پایان اعتبار (میلادی، اختیاری)").fill("2030-12-31");
    await form.getByRole("button", { name: "ساخت کد تخفیف", exact: true }).click();
    const existing = page.locator("details").filter({ has: page.locator("summary").filter({ hasText: "SALE10" }) });
    await expect(existing).toBeVisible();
    const coupon = await connection.collection("coupons").findOne({ code: "SALE10" });
    expect(coupon?.value).toBe(10);
    expect(coupon?.expiresAt.toISOString()).toBe("2030-12-31T20:29:59.999Z");
    await existing.locator("summary").click();
    await existing.getByLabel("سقف تخفیف (تومان، اختیاری)").fill("600000");
    await existing.getByRole("button", { name: "ذخیره تخفیف", exact: true }).click();
    await expect.poll(async () => (await connection.collection("coupons").findOne({ code: "SALE10" }))?.maxDiscount).toBe(600000);
  });

  test("checkout previews a coupon, removes it, rejects invalid codes and sends it to payment", async ({ page }) => {
    await page.addInitScript(({ id }) => {
      localStorage.setItem("lamerd-cart", JSON.stringify({ state: { items: [{
        productId: id, slug: "commerce-test-laptop", name: "لپ‌تاپ آزمایشی تخفیف و دیدگاه", englishName: "لپ‌تاپ آزمایشی",
        brand: "ASUS", originalPrice: 10000000, finalPrice: 9000000, discountPercent: 10,
        quantity: 1, stock: 10, specs: {}, warranty: "گارانتی آزمایشی", image: "", giftWrap: false,
      }] }, version: 0 }));
      localStorage.setItem("lamerd-checkout", JSON.stringify({ state: {
        selectedDate: { fullDate: "1405/07/01", dayName: "چهارشنبه", dayNumber: "۱", monthName: "مهر" },
        selectedSlot: "15-16", serviceType: "normal", shippingMethod: "tipax_cod", isLegalOrder: false,
        selectedAddress: { _id: "fixture", postalCode: "1234567890", address: "نشانی آزمایشی", city: "لامرد", receiverName: "کاربر آزمایشی", receiverPhone: "09123456789" },
      }, version: 0 }));
    }, { id: productId.toString() });
    await page.goto("/checkout/payment");
    const field = page.getByLabel("کد تخفیف خود را وارد کنید");
    await field.fill("MISSING");
    await page.getByRole("button", { name: "اعمال کد", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("کد تخفیف یافت نشد");
    await field.fill("sale10");
    await page.getByRole("button", { name: "اعمال کد", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("۶۰۰٬۰۰۰");
    await expect(page.locator("aside")).toContainText("۸٬۴۹۹٬۰۰۰");
    await page.getByRole("button", { name: "حذف کد", exact: true }).click();
    await expect(page.locator("aside")).toContainText("۹٬۰۹۹٬۰۰۰");
    await field.fill("SALE10");
    await page.getByRole("button", { name: "اعمال کد", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("اعمال شد");
    let submittedCode: unknown;
    await page.route("**/api/payment/request", async (route) => {
      submittedCode = route.request().postDataJSON().discountCode;
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "توقف پرداخت آزمایشی" }) });
    });
    await page.getByRole("button", { name: "پرداخت امن با زرین‌پال", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("توقف پرداخت آزمایشی");
    expect(submittedCode).toBe("SALE10");
    await page.screenshot({ path: "/tmp/lamerd-commerce-checkout.png", fullPage: true });
  });
});
