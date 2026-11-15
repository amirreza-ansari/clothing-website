import { expect, test } from "@playwright/test";

test("contact page shows branch phones, responsive layouts and accessible FAQs", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("heading", { name: "تماس با ما", exact: true })).toBeVisible();
  for (const [id, phone] of [["lamerd", "07152739175"], ["asalouyeh", "09170037770"], ["dehshikh", "09194779006"]]) {
    await expect(page.locator(`#branch-${id}`).getByRole("link", { name: "تماس با شعبه", exact: true })).toHaveAttribute("href", `tel:${phone}`);
  }
  for (const [width, theme] of [[1440, "light"], [390, "light"], [390, "dark"], [320, "dark"]] as const) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(theme => document.documentElement.classList.toggle("dark", theme === "dark"), theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/lapiran-contact-${width}-${theme}.png`, fullPage: true });
  }
  const faq = page.locator("main details").first();
  await faq.locator("summary").click();
  await expect(faq.locator("p")).toBeVisible();
  await page.getByRole("button", { name: "باز کردن منوی فروشگاه" }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "تماس با ما", exact: true })).toBeVisible();
});

// Explicitly opt in only on an isolated database: this test publishes branch edits.
test("admin branch changes persist and publish to the contact page", async ({ page }) => {
  test.skip(process.env.CONTACT_E2E_WRITE !== "1" || !process.env.ADMIN_E2E_PASSWORD, "Requires an isolated database and admin credentials");
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  await page.goto("/admin/settings#branches");
  const section = page.locator("#branches");
  const branch = section.locator("fieldset fieldset").first();
  const originalAddress = await branch.getByLabel("نشانی کامل شعبه").inputValue();
  const originalPhone = await branch.getByLabel("شماره تلفن شعبه").inputValue();
  await branch.getByLabel("نشانی کامل شعبه").fill("نشانی آزمایشی شعبه لامرد");
  await branch.getByLabel("شماره تلفن شعبه").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await section.getByRole("button", { name: "ذخیره اطلاعات شعبه‌ها" }).click();
  await expect(section.getByRole("status")).toContainText("تغییرات ذخیره");
  await page.reload();
  await expect(branch.getByLabel("نشانی کامل شعبه")).toHaveValue("نشانی آزمایشی شعبه لامرد");
  await expect(branch.getByLabel("شماره تلفن شعبه")).toHaveValue("۰۹۱۲۳۴۵۶۷۸۹");
  const contact = await page.context().newPage();
  await contact.goto("/support");
  await expect(contact.locator("#branch-lamerd address")).toHaveText("نشانی آزمایشی شعبه لامرد");
  await expect(contact.locator("#branch-lamerd").getByRole("link", { name: "تماس با شعبه", exact: true })).toHaveAttribute("href", "tel:09123456789");
  await branch.getByLabel("نشانی کامل شعبه").fill(originalAddress);
  await branch.getByLabel("شماره تلفن شعبه").fill(originalPhone);
  await section.getByRole("button", { name: "افزودن شعبه" }).click();
  const added = section.locator("fieldset fieldset").last();
  await added.getByLabel("نام شعبه").fill("شعبه آزمایشی");
  await added.getByLabel("استان", { exact: true }).fill("فارس");
  await added.getByLabel("شهر یا منطقه").fill("شهر آزمایشی");
  await added.getByLabel("نشانی کامل شعبه").fill("نشانی شعبه آزمایشی");
  await added.getByLabel("شماره تلفن شعبه").fill("۰۷۱۵۲۷۳۹۱۷۵");
  await section.getByRole("button", { name: "ذخیره اطلاعات شعبه‌ها" }).click();
  await expect(section.getByRole("status")).toContainText("تغییرات ذخیره");
  await contact.reload();
  await expect(contact.getByRole("heading", { name: "شهر آزمایشی", exact: true })).toBeVisible();
  await added.getByRole("button", { name: "حذف شعبه آزمایشی" }).click();
  await section.getByRole("button", { name: "ذخیره اطلاعات شعبه‌ها" }).click();
  await expect(section.getByRole("status")).toContainText("تغییرات ذخیره");
  await contact.reload();
  await expect(contact.locator("main article")).toHaveCount(3);
  await contact.close();
});
