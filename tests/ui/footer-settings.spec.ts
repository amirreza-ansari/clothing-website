import { expect, test } from "@playwright/test";

// Publishes and deletes footer content: use only an isolated local test database.
test("footer settings persist edits, additions and deletions on desktop and mobile", async ({ page }) => {
  test.skip(!process.env.ADMIN_E2E_PASSWORD, "Requires an isolated admin server");
  test.setTimeout(120_000);
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  await page.goto("/admin/settings");
  const form = page.locator('form[data-mentor-form="settings"]');
  const editor = page.getByRole("region", { name: "محتوای پایین صفحه" });
  const save = async () => {
    await form.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(form.getByRole("status")).toContainText("تغییرات ذخیره");
  };
  const initialCount = await editor.getByRole("button", { name: /^حذف شماره/ }).count();
  await editor.getByRole("button", { name: "افزودن شماره تماس" }).click();
  const newIndex = (initialCount + 1).toLocaleString("fa-IR");
  await editor.getByLabel(`شماره تلفن ${newIndex}`, { exact: true }).fill("۰۲۱ ۱۲۳۴۵۶۷۸");
  await editor.getByLabel(`عنوان شماره ${newIndex}`, { exact: true }).fill("شماره آزمایشی");
  await editor.getByLabel("عنوان اطلاعات تماس پایین صفحه", { exact: true }).fill("ارتباط با تیم فروش");
  await editor.getByLabel("متن حقوق فروشگاه", { exact: true }).fill("حقوق آزمایشی {year} {storeName}");
  await editor.getByRole("button", { name: "افزودن پیوند", exact: true }).click();
  const linkCount = await editor.getByRole("button", { name: /^حذف پیوند/ }).count();
  const linkIndex = linkCount.toLocaleString("fa-IR");
  await editor.getByLabel(`عنوان پیوند ${linkIndex}`, { exact: true }).fill("راهنمای آزمایشی");
  await editor.getByLabel(`نشانی پیوند ${linkIndex}`, { exact: true }).fill("/support?footer=test");
  await form.getByLabel("پیوند صفحه اینماد", { exact: true }).fill("https://trustseal.enamad.ir/?id=123&Code=Test");
  await save();
  await page.reload();
  await expect(editor.getByLabel(`شماره تلفن ${newIndex}`, { exact: true })).toHaveValue("02112345678");
  await page.goto("/support");
  const footer = page.locator("footer");
  await expect(footer.locator('a[href="tel:07152739175"]')).toHaveText(/۰۷۱۵۲۷۳۹۱۷۵/);
  await expect(footer.locator('a[href="tel:02112345678"]')).toContainText("شماره آزمایشی");
  await expect(footer.getByRole("heading", { name: "ارتباط با تیم فروش" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "راهنمای آزمایشی" })).toHaveAttribute("href", "/support?footer=test");
  await expect(footer.locator('a[href="https://trustseal.enamad.ir/?id=123&Code=Test"]')).toBeVisible();
  await expect(footer).toContainText("حقوق آزمایشی");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await footer.scrollIntoViewIfNeeded();
    expect(await footer.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
    if (width === 1440) {
      const phones = footer.locator('a[href^="tel:"]');
      const first = await phones.nth(0).boundingBox();
      const second = await phones.nth(1).boundingBox();
      expect(first?.y).toBe(second?.y);
      await footer.screenshot({ path: "/tmp/lapiran-footer-desktop.png" });
    }
  }
  await page.screenshot({ path: "/tmp/lapiran-footer-mobile.png", fullPage: true });
  await page.goto("/admin/settings");
  expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
  while (await editor.getByRole("button", { name: /^حذف شماره/ }).count()) {
    await editor.getByRole("button", { name: /^حذف شماره/ }).first().click();
  }
  while (await editor.getByRole("button", { name: /^حذف پیوند/ }).count()) {
    await editor.getByRole("button", { name: /^حذف پیوند/ }).first().click();
  }
  await form.getByLabel("پیوند صفحه اینماد", { exact: true }).fill("");
  await save();
  await page.reload();
  await expect(editor.getByRole("button", { name: /^حذف شماره/ })).toHaveCount(0);
  await page.goto("/support");
  await expect(footer.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(footer.locator("nav a")).toHaveCount(0);
  await expect(footer.locator('a[href*="trustseal.enamad.ir"]')).toHaveCount(0);
  await expect(footer.getByAltText("نماد اعتماد الکترونیکی (اینماد)")).toBeVisible();
});
