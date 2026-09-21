import { expect, test, type Page } from "@playwright/test";
import mongoose from "mongoose";
import { createHmac, scryptSync } from "node:crypto";
import { defaultSiteContent } from "../../src/lib/site-defaults";

const uri = process.env.ACCOUNT_UI_TEST_MONGODB_URI;
const secret = process.env.ACCOUNT_UI_TEST_AUTH_SECRET;
const userId = new mongoose.Types.ObjectId();
const otherUserId = new mongoose.Types.ObjectId();
const emptyUserId = new mongoose.Types.ObjectId();
const blockedUserId = new mongoose.Types.ObjectId();
const orderId = new mongoose.Types.ObjectId();
const otherOrderId = new mongoose.Types.ObjectId();
const addressId = new mongoose.Types.ObjectId();
const password = "Account-test-password-2026";
const mobileNumber = "09123456789";
const address = { receiverName: "گیرنده آزمایشی", receiverPhone: mobileNumber, city: "لامرد", postalCode: "1234567890", address: "خیابان آزمایشی، کوچه اول، پلاک ۱۲" };

async function authenticate(page: Page, id = userId) {
  const issued = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ v: 1, sub: String(id), iat: issued, exp: issued + 3600, nonce: "account-browser-test-session" })).toString("base64url");
  const signature = createHmac("sha256", secret!).update(`user:${payload}`).digest("base64url");
  await page.context().addCookies([{ name: "lamerd_user_session", value: `${payload}.${signature}`, url: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000" }]);
}

test.describe("customer account", () => {
  test.skip(!uri || !secret, "Requires an isolated local account database and matching server auth secret");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;

  test.beforeEach(async ({ page }) => {
    page.on("pageerror", (error) => console.error("Account browser error:", error.message));
  });

  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    const salt = "account-test-salt";
    await connection.collection("users").insertMany([
      { _id: userId, name: "کاربر آزمایشی", mobileNumber, email: "before@example.com", role: "user", isBlocked: false, passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`, addresses: [{ _id: addressId, ...address }], favoriteProductIds: [] },
      { _id: otherUserId, name: "کاربر دیگر", mobileNumber: "09120000000", role: "user", addresses: [], favoriteProductIds: [] },
      { _id: emptyUserId, name: "کاربر تازه", mobileNumber: "09120000001", role: "user", addresses: [], favoriteProductIds: [] },
      { _id: blockedUserId, name: "کاربر مسدود", mobileNumber: "09120000002", role: "user", isBlocked: true, addresses: [], favoriteProductIds: [] },
    ]);
    const base = { userId, items: [{ productId: "removed-product", name: "لپ‌تاپ خریداری‌شده", price: 12000000, qty: 1, warranty: "گارانتی هجده‌ماهه" }], shippingMethod: "tipax", shippingCost: 0, totalAmount: 11500000, discountAmount: 500000, address, deliveryDate: "1405/07/01", deliverySlot: "15-16", createdAt: new Date(), updatedAt: new Date(), status: "shipped", paymentStatus: "paid", trackingCode: "12345678901234567890", zarinpalRefId: "987654321" };
    await connection.collection("orders").insertMany([
      { ...base, _id: orderId },
      { ...base, _id: otherOrderId, userId: otherUserId, items: [{ ...base.items[0], name: "خرید خصوصی کاربر دیگر" }] },
      ...Array.from({ length: 10 }, (_, index) => ({ ...base, _id: new mongoose.Types.ObjectId(), status: "delivered", createdAt: new Date(Date.now() - (index + 1) * 86400000) })),
      { ...base, _id: new mongoose.Types.ObjectId(), status: "processing", paymentStatus: "failed", createdAt: new Date(Date.now() - 12 * 86400000) },
    ]);
    await connection.db!.collection<{ _id: string; key: string; content: unknown }>("sitecontents").insertOne({ _id: "storefront", key: "storefront", content: { ...defaultSiteContent, blogMigratedAt: new Date().toISOString() } });
  });

  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("protects account routes and returns to the requested page after login", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Forders/);
    await expect(page.getByRole("link", { name: "ثبت‌نام کنید" })).toHaveAttribute("href", "/signup?next=%2Faccount%2Forders");
    await page.getByLabel("شماره موبایل", { exact: true }).fill(mobileNumber);
    await page.getByLabel("رمز عبور", { exact: true }).fill(password);
    await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/orders$/);
    await expect(page.getByRole("heading", { name: "سفارش‌های من" })).toBeVisible();
  });

  test("shows owned purchases, filters and pagination without disclosing another customer's order", async ({ page }) => {
    await authenticate(page);
    await page.goto("/account/orders");
    await expect(page.locator("main article")).toHaveCount(10);
    await expect(page.getByText("خرید خصوصی کاربر دیگر")).toHaveCount(0);
    await page.getByRole("link", { name: "صفحه بعد", exact: true }).click();
    await expect(page.locator("main article")).toHaveCount(2);
    await page.getByRole("navigation", { name: "فیلتر سفارش‌ها" }).getByRole("link", { name: "جاری", exact: true }).click();
    await expect(page.locator("main article")).toHaveCount(1);
    await page.getByRole("link", { name: "جزئیات و پیگیری", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/account/orders/${orderId}$`));
    await expect(page.getByText("۱۱٬۵۰۰٬۰۰۰ تومان", { exact: true })).toBeVisible();
    await expect(page.getByText("۱۲۳۴۵۶۷۸۹۰۱۲۳۴۵۶۷۸۹۰", { exact: true })).toBeVisible();
    await expect(page.getByText("پس‌کرایه؛ پرداخت هنگام تحویل")).toBeVisible();
    await expect(page.getByText("لپ‌تاپ خریداری‌شده", { exact: true })).toBeVisible();
    await page.goto(`/account/orders/${otherOrderId}`);
    await expect(page.getByRole("heading", { name: "سفارش پیدا نشد" })).toBeVisible();
    await expect(page.getByText("خرید خصوصی کاربر دیگر")).toHaveCount(0);
    await page.goto("/account/orders/invalid-id");
    await expect(page.getByRole("heading", { name: "سفارش پیدا نشد" })).toBeVisible();
  });

  test("profile changes persist and cannot change identity or role", async ({ page }) => {
    await authenticate(page);
    await page.goto("/account/profile");
    await page.getByLabel("نام و نام خانوادگی", { exact: true }).fill("نام ویرایش‌شده");
    await page.getByLabel("ایمیل (اختیاری)").fill("updated@example.com");
    await page.getByRole("form", { name: "ویرایش اطلاعات حساب" }).evaluate((form, id) => {
      for (const [name, value] of Object.entries({ role: "admin", userId: id, mobileNumber: "09121111111" })) {
        const input = document.createElement("input"); input.type = "hidden"; input.name = name; input.value = value; form.append(input);
      }
    }, String(otherUserId));
    await page.getByRole("button", { name: "ذخیره اطلاعات", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("اطلاعات حساب شما ذخیره شد");
    await page.reload();
    await expect(page.getByLabel("نام و نام خانوادگی", { exact: true })).toHaveValue("نام ویرایش‌شده");
    await expect(page.getByLabel("ایمیل (اختیاری)")).toHaveValue("updated@example.com");
    const stored = await connection.collection("users").findOne({ _id: userId });
    expect(stored?.role).toBe("user"); expect(stored?.mobileNumber).toBe(mobileNumber);
    expect((await connection.collection("users").findOne({ _id: otherUserId }))?.name).toBe("کاربر دیگر");
  });

  test("manages saved addresses shared with checkout and preserves order snapshots", async ({ page }) => {
    await authenticate(page);
    await page.goto("/account/addresses");
    await page.getByRole("button", { name: "ویرایش", exact: true }).click();
    await page.getByLabel("نام گیرنده", { exact: true }).fill("گیرنده جدید");
    await page.getByRole("button", { name: "به‌روزرسانی آدرس", exact: true }).click();
    await expect(page.getByText("گیرنده جدید", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText("گیرنده جدید", { exact: true })).toBeVisible();
    expect((await connection.collection("orders").findOne({ _id: orderId }))?.address.receiverName).toBe(address.receiverName);
    await page.addInitScript(() => localStorage.setItem("lamerd-cart", JSON.stringify({ state: { items: [{ productId: "test-cart-item", slug: "test", name: "کالای آزمایشی", brand: "ASUS", originalPrice: 10000, finalPrice: 10000, discountPercent: 0, quantity: 1, stock: 5, specs: {}, warranty: "اصالت", image: "", giftWrap: false }] }, version: 0 })));
    await page.goto("/checkout/shipping");
    await expect(page.getByText("گیرنده جدید", { exact: true })).toBeVisible();
    await page.goto("/account/addresses");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "حذف", exact: true }).click();
    await expect(page.getByText("گیرنده جدید", { exact: true })).toHaveCount(0);
    await expect.poll(async () => (await connection.collection("users").findOne({ _id: userId }))?.addresses.length).toBe(0);
  });

  test("dashboard and order detail fit mobile and dark mode, and logout protects the account", async ({ page }) => {
    await authenticate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "نام ویرایش‌شده، خوش آمدید" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: "/tmp/lapiran-account-mobile.png", fullPage: true });
    await page.goto(`/account/orders/${orderId}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("navigation", { name: "منوی حساب کاربری" }).getByRole("button", { name: "خروج از حساب", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/account/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fprofile/);
  });

  test("password change rejects an incorrect current password and persists the new credential", async ({ page }) => {
    await authenticate(page);
    await page.goto("/account/profile");
    const newPassword = "Updated-account-password-2026";
    async function fillPassword(current: string) {
      await page.getByLabel("رمز عبور فعلی", { exact: true }).fill(current);
      await page.getByLabel("رمز عبور جدید", { exact: true }).fill(newPassword);
      await page.getByLabel("تکرار رمز عبور جدید", { exact: true }).fill(newPassword);
      await page.getByRole("button", { name: "ذخیره رمز جدید", exact: true }).click();
    }
    await fillPassword("wrong-password");
    await expect(page.getByRole("form", { name: "تغییر رمز عبور", exact: true }).getByRole("alert")).toContainText("رمز عبور فعلی نادرست است");
    await fillPassword(password);
    await expect(page.getByRole("status")).toContainText("رمز عبور شما با موفقیت تغییر کرد");
    await page.context().clearCookies();
    await page.goto("/login?next=%2Faccount");
    await page.getByLabel("شماره موبایل", { exact: true }).fill(mobileNumber);
    await page.getByLabel("رمز عبور", { exact: true }).fill(newPassword);
    await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
    await expect(page).toHaveURL(/\/account$/);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "/tmp/lapiran-account-desktop.png", fullPage: true });
  });

  test("new customers see empty states and blocked sessions cannot enter the account", async ({ page }) => {
    await authenticate(page, emptyUserId);
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "هنوز سفارشی ثبت نکرده‌اید" })).toBeVisible();
    await page.goto("/account/orders?status=canceled");
    await expect(page.getByRole("heading", { name: "سفارشی در این بخش ندارید" })).toBeVisible();
    await authenticate(page, blockedUserId);
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  });
});
