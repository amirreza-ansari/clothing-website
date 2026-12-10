import { test, expect } from "@playwright/test";

test.describe("store overview with isolated admin fixtures", () => {
  test.skip(process.env.OVERVIEW_E2E !== "1", "Run on a local server with scripts/admin-ui-seed.ts fixtures");
  test.beforeEach(async ({ page }) => {
    await page.goto("/admin/overview");
    if (page.url().includes("/admin/login")) {
      await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
      await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    }
    await expect(page.getByRole("heading", { name: "نمای کلی داشبورد" })).toBeVisible();
    await expect(page.locator('[data-mentor="help"]')).toBeEnabled();
  });
  test("sales periods, daily inspection, both order dimensions and rankings", async ({ page }) => {
    const report = page.locator(".ov-sales");
    for (const key of ["1", "7", "90", "365", "30"]) {
      await report.getByRole("combobox").selectOption(key);
      await expect(report.getByRole("combobox")).toBeEnabled();
      await expect(report.getByRole("slider")).toHaveAttribute("max", String(Math.max(1, Number(key) - 1)));
    }
    await report.getByRole("checkbox").check();
    await report.getByRole("slider").focus();
    await report.getByRole("slider").press("ArrowRight");
    await expect(report.locator(".ov-tip")).toContainText("تومان");
    await report.getByRole("combobox").selectOption("custom");
    const start = report.getByLabel("از تاریخ");
    await start.fill(await report.getByLabel("تا تاریخ").inputValue());
    await report.getByRole("button", { name: "اعمال بازه" }).click();
    await expect(report.getByRole("slider")).toHaveAttribute("max", "1");
    await start.fill("۱۴۰۳/۱۳/۳۱");
    await report.getByRole("button", { name: "اعمال بازه" }).click();
    await expect(report.getByRole("alert")).toBeVisible();
    const donut = page.locator(".ov-status");
    await expect(donut.locator(".ov-donut strong")).toHaveText("۱۲");
    await donut.getByRole("combobox").selectOption("payment");
    await expect(donut.locator(".ov-legend a").filter({ hasText: "پرداخت‌شده" })).toContainText("۹");
    await page.getByLabel("مرتب‌سازی محصولات پرفروش").selectOption("total");
    await expect(page.locator(".ov-ranked li")).toHaveCount(5);
    const segment = donut.locator('svg a[href$="status=paid"]');
    await segment.focus(); await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/admin\/orders\?status=paid/);
    await page.goto("/admin/overview");
    await page.locator(".ov-legend a").first().click();
    await expect(page).toHaveURL(/admin\/orders\?status=processing/);
  });
  test("search, sorting, filtering, pagination and order details", async ({ page }) => {
    const orders = page.locator('[data-mentor="overview-orders"]');
    const first = await orders.locator(".ov-code").first().textContent();
    await orders.getByRole("button", { name: "صفحه بعدی" }).click();
    await expect(orders.locator(".ov-pagination")).toContainText("صفحه ۲");
    await expect(orders.locator(".ov-code").first()).not.toHaveText(first!);
    await orders.getByLabel("جستجوی سفارش").fill(first!);
    await orders.getByLabel("اعمال جستجو").click();
    await expect(orders.locator("tbody tr")).toHaveCount(1);
    await expect(orders.locator(".ov-code")).toHaveText(first!);
    await orders.getByLabel("جستجوی سفارش").fill("");
    await orders.getByLabel("اعمال جستجو").click();
    await expect(orders.locator("tbody tr")).toHaveCount(5);
    await orders.getByLabel("مرتب‌سازی سفارش‌ها").selectOption("amount");
    await expect(orders.getByLabel("مرتب‌سازی سفارش‌ها")).toHaveValue("amount");
    await orders.getByLabel("فیلتر وضعیت سفارش").selectOption("failed");
    await expect(orders).toContainText("سفارشی با این مشخصات پیدا نشد.");
    await orders.getByLabel("فیلتر وضعیت سفارش").selectOption("paid");
    await expect(orders.locator(".ov-pay").first()).toHaveText("پرداخت‌شده");
    await orders.getByRole("link", { name: "جزئیات" }).first().click();
    await expect(page).toHaveURL(/admin\/orders\?q=[\da-f]{24}$/);
    await expect(page.locator("main details")).toHaveCount(1);
  });
  test("desktop, tablet and mobile layouts retain navigation", async ({ page }) => {
    for (const width of [1440, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(page.locator(".ov-kpi")).toHaveCount(4);
    }
    await page.getByLabel("باز کردن منوی مدیریت").click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "نمای کلی", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "بستن منو" }).click();
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.getByLabel("جمع کردن منوی کناری").click();
    await expect(page.locator("aside")).toHaveCSS("width", "72px");
    await page.getByLabel("گسترش منوی کناری").click();
    await page.getByLabel("تغییر به حالت تاریک").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});
