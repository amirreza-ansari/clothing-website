import { expect, test, type Page } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.OTP_UI_TEST_MONGODB_URI;
const provider = process.env.OTP_UI_TEST_PROVIDER_URL;
const mobile = "09123456789";
const persian = (code: string) => code.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
let connection: mongoose.Connection;

test.describe("OTP login", () => {
  test.skip(!uri || !provider, "Run npm run test:otp:ui for the isolated database and SMS service");
  test.describe.configure({ timeout: 90_000 });
  test.beforeAll(async () => {
    expect(new URL(uri!).hostname).toBe("127.0.0.1");
    expect(new URL(uri!).pathname).toBe("/otp_test");
    connection = await mongoose.createConnection(uri!).asPromise();
  });
  test.beforeEach(async ({ request }) => {
    await connection.collection("users").deleteMany({});
    await connection.collection("operationalguards").deleteMany({});
    await request.delete(`${provider}/control`);
  });
  test.afterAll(async () => { await connection?.close(); });

  async function send(page: Page, next = "/account/orders") {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await page.getByLabel("شماره موبایل", { exact: true }).fill(persian(mobile));
    await page.getByRole("button", { name: "دریافت کد ورود", exact: true }).click();
    await expect(page.getByRole("heading", { name: "کد ورود را وارد کنید" })).toBeVisible();
    await expect(page.getByRole("timer")).toContainText(/[۴۵]:[۰-۹]{2}/);
    const response = await page.request.get(`${provider}/control`);
    return (await response.json()).messages.at(-1).token as string;
  }
  async function paste(page: Page, code: string, digit = "۱") {
    await page.getByRole("textbox", { name: `رقم ${digit} کد ورود` }).evaluate((element, value) => {
      const clipboardData = new DataTransfer(); clipboardData.setData("text", value);
      element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData }));
    }, code);
  }
  async function noSession(page: Page) {
    expect((await page.context().cookies()).find((cookie) => cookie.name === "lamerd_user_session")).toBeUndefined();
  }

  test("wrong code stays logged out; Persian pasted code redirects once and creates a valid session", async ({ page }) => {
    await connection.collection("users").insertOne({ mobileNumber: mobile, name: "کاربر آزمایشی", isBlocked: false });
    const code = await send(page);
    await expect(page.getByRole("button", { name: "تأیید و ورود", exact: true })).toBeDisabled();
    await paste(page, "000000");
    await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("درست نیست"); await noSession(page);
    await paste(page, persian(code));
    await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/orders$/);
    const session = (await page.context().cookies()).find((cookie) => cookie.name === "lamerd_user_session")!;
    expect(session.httpOnly).toBe(true); expect(session.sameSite).toBe("Lax");
    await expect(page.getByRole("heading", { name: "سفارش‌های من" })).toBeVisible();
    const stored = await connection.collection("users").findOne({ mobileNumber: mobile });
    expect(stored?.otpCode).toBeNull();
  });

  test("first login redirects to profile setup and accepts SMS autofill", async ({ page }) => {
    const code = await send(page, "/checkout/payment");
    await page.getByRole("textbox", { name: "رقم ۱ کد ورود" }).fill(code);
    await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/profile\?setup=1&next=%2Fcheckout%2Fpayment$/);
    await expect(page.getByRole("heading", { name: "اطلاعات حساب" })).toBeVisible();
  });

  test("resend cooldown, failure recovery and replacement clear stale errors and input", async ({ page }) => {
    await page.clock.install();
    const first = await send(page);
    const resend = page.getByRole("button", { name: /ارسال دوباره کد/ });
    await expect(resend).toBeDisabled();
    await paste(page, "000000");
    await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toBeVisible();
    await page.clock.fastForward(61_000);
    await connection.collection("users").updateOne({ mobileNumber: mobile }, { $set: { otpResendAt: new Date(0) } });
    await page.request.post(`${provider}/control`, { data: { status: 424 } });
    await resend.click();
    await expect(page.locator("main").getByRole("alert")).toContainText("ارسال کد ورود انجام نشد"); await noSession(page);
    await page.request.post(`${provider}/control`, { data: { status: 0 } });
    await resend.click();
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "رقم ۱ کد ورود" })).toHaveValue("");
    await expect(resend).toBeDisabled();
    const messages = (await (await page.request.get(`${provider}/control`)).json()).messages;
    expect(messages).toHaveLength(2);
    if (first !== messages[1].token) {
      await paste(page, first);
      await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
      await expect(page.locator("main").getByRole("alert")).toContainText("درست نیست"); await noSession(page);
    }
  });

  test("timer expires even across a suspended tab and the server rejects expiry independently", async ({ page }) => {
    await page.clock.install();
    const code = await send(page);
    await connection.collection("users").updateOne({ mobileNumber: mobile }, { $set: { otpExpiresAt: new Date(0) } });
    await paste(page, code);
    await page.getByRole("button", { name: "تأیید و ورود", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("اعتبار کد ورود تمام شده"); await noSession(page);
    await page.getByRole("button", { name: "ویرایش شماره موبایل" }).click();
    await expect(page.getByLabel("شماره موبایل", { exact: true })).toHaveValue(mobile);
    await connection.collection("users").updateOne({ mobileNumber: mobile }, { $set: { otpResendAt: new Date(0) } });
    await page.getByRole("button", { name: "دریافت کد ورود", exact: true }).click();
    await expect(page.getByRole("timer")).toBeVisible();
    await page.clock.fastForward(301_000);
    await expect(page.getByRole("status")).toContainText("کد قابل استفاده نیست");
    await expect(page.getByRole("button", { name: "تأیید و ورود", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: /ارسال دوباره کد/ })).toBeEnabled();
  });

  test("mobile layout, keyboard navigation, number editing and dark theme", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/login");
    await page.screenshot({ path: "/tmp/lapiran-login-mobile.png", fullPage: true });
    await send(page);
    const first = page.getByRole("textbox", { name: "رقم ۱ کد ورود" });
    await first.pressSequentially("12");
    await expect(page.getByRole("textbox", { name: "رقم ۳ کد ورود" })).toBeFocused();
    await page.keyboard.press("Backspace");
    await expect(page.getByRole("textbox", { name: "رقم ۲ کد ورود" })).toBeFocused();
    await paste(page, "١٢٣٤٥٦", "۲");
    await expect(first).toHaveValue("1");
    await expect(page.getByRole("textbox", { name: "رقم ۶ کد ورود" })).toHaveValue("6");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const box = await first.boundingBox(); expect(Math.abs(box!.width - box!.height)).toBeLessThan(2);
    await page.screenshot({ path: "/tmp/lapiran-otp-mobile.png", fullPage: true });
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await expect(first).toHaveCSS("background-color", "rgb(13, 17, 23)");
    await page.screenshot({ path: "/tmp/lapiran-otp-dark.png", fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    await expect(first).toHaveCSS("background-color", "rgb(248, 250, 252)");
    await expect(page.getByAltText("تصویر لپ‌تاپ و خرید آنلاین")).toBeVisible();
    await expect.poll(() => page.getByAltText("تصویر لپ‌تاپ و خرید آنلاین").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({ path: "/tmp/lapiran-otp-desktop.png", fullPage: true });
    await page.getByRole("button", { name: "ویرایش شماره موبایل" }).click();
    await expect(page.getByLabel("شماره موبایل", { exact: true })).toHaveValue(mobile);
    await page.getByRole("button", { name: "دریافت کد ورود", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "رقم ۱ کد ورود" })).toHaveValue("");
    expect((await (await page.request.get(`${provider}/control`)).json()).messages).toHaveLength(1);
  });

  test("invalid phone and provider rejection never create a session", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("شماره موبایل", { exact: true }).fill("12345");
    await page.getByRole("button", { name: "دریافت کد ورود", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("معتبر نیست");
    await page.request.post(`${provider}/control`, { data: { status: 418 } });
    await page.getByLabel("شماره موبایل", { exact: true }).fill(mobile);
    await page.getByRole("button", { name: "دریافت کد ورود", exact: true }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("ارسال کد ورود انجام نشد");
    await noSession(page);
  });
});
