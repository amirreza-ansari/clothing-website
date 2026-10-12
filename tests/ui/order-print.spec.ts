import { expect, test, type Page } from "@playwright/test";

// Use the isolated admin fixtures documented in docs/admin-dashboard.md.
const password = process.env.ADMIN_E2E_PASSWORD;

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(password!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
}

test.describe("order packing slip", () => {
  test.skip(!password, "Requires an isolated admin server and ADMIN_E2E_PASSWORD");

  test("requires admin access even when opened directly", async ({ page }) => {
    await page.goto("/admin/orders/000000000000000000000000/print");
    await expect(page).toHaveURL(/admin\/login/);
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("handles invalid and missing orders", async ({ page }) => {
    await login(page);
    for (const id of ["invalid-id", "000000000000000000000000"]) {
      const response = await page.goto(`/admin/orders/${id}/print`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("article")).toHaveCount(0);
    }
  });

  test("prints only the selected purchase, including in dark mode", async ({ page }) => {
    await login(page);
    await page.goto("/admin/orders?status=paid");
    const order = page.locator("details[data-mentor-record]").first();
    const orderId = await order.getAttribute("data-mentor-record");
    const recipient = await order.locator("summary h2").innerText();
    await order.locator("summary").click();
    const products = await order.getByRole("heading", { level: 4 }).allTextContents();
    const [printPage] = await Promise.all([
      page.waitForEvent("popup"),
      order.getByRole("link", { name: "چاپ برگه ارسال" }).click(),
    ]);
    await printPage.waitForLoadState();
    const sheet = printPage.getByRole("article", { name: "برگه ارسال سفارش" });
    await expect(sheet).toContainText(orderId!);
    await expect(sheet).toContainText(recipient);
    for (const product of products) {
      await expect(sheet.getByRole("table")).toContainText(product.replace(" (در زبانه جدید)", ""));
    }
    await expect(sheet).toContainText("شماره تماس:");
    await expect(sheet).toContainText("نشانی کامل:");
    await expect(sheet).toContainText("کد پستی:");
    await expect(sheet).toContainText("تعداد کل کالاها:");
    await expect(printPage.getByRole("navigation", { name: "مدیریت فروشگاه" })).toHaveCount(0);

    await printPage.evaluate(() => {
      document.documentElement.classList.add("dark");
      window.print = () => { document.documentElement.dataset.printCalled = "true"; };
    });
    await printPage.getByRole("button", { name: "چاپ برگه ارسال" }).click();
    await expect(printPage.locator("html")).toHaveAttribute("data-print-called", "true");
    await printPage.emulateMedia({ media: "print" });
    await expect(printPage.getByRole("button", { name: "چاپ برگه ارسال" })).toBeHidden();
    await expect(printPage.getByRole("link", { name: "بازگشت به سفارش" })).toBeHidden();
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(sheet).toHaveCSS("color", "rgb(17, 17, 17)");
    await printPage.pdf({ path: "/tmp/lapiran-order-print.pdf", preferCSSPageSize: true });
    await printPage.emulateMedia({ media: "screen" });
    await printPage.setViewportSize({ width: 390, height: 844 });
    expect(await printPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await printPage.screenshot({ path: "/tmp/lapiran-order-print.png", fullPage: true });
    await printPage.close();
  });
});
