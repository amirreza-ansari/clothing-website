import { expect, test } from "@playwright/test";

// This test publishes edits: enable only against an isolated server/database.
test("admin map pins persist, update contact maps and directions, and can be cleared", async ({ page }) => {
  test.skip(process.env.BRANCH_MAP_E2E_WRITE !== "1" || !process.env.ADMIN_E2E_PASSWORD, "Requires an isolated database and admin credentials");
  test.setTimeout(90_000);
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  await page.goto("/admin/settings#branches");
  const section = page.locator("#branches");
  const branch = section.locator("fieldset fieldset").first();
  const payload = () => section.locator('input[name="payload"]').inputValue().then(value => JSON.parse(value));
  const original = await payload();
  await branch.getByRole("button", { name: "انتخاب موقعیت روی نقشه" }).click();
  const map = branch.getByRole("region", { name: /انتخاب موقعیت/ });
  await expect(map.getByRole("button", { name: "بزرگ‌نمایی", exact: true })).toBeVisible();
  // Map interaction works independently of tile-provider/network availability.
  await map.click({ position: { x: 170, y: 150 } });
  const marker = map.locator(".leaflet-marker-icon");
  await expect(marker).toBeVisible();
  const clicked = (await payload())[0].location;
  const box = (await marker.boundingBox())!;
  await page.mouse.move(box.x + 16, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(box.x + 76, box.y + 46, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await payload())[0].location).not.toEqual(clicked);
  const selected = (await payload())[0].location;
  expect((await payload()).slice(1)).toEqual(original.slice(1));
  await section.getByRole("button", { name: "ذخیره اطلاعات شعبه‌ها" }).click();
  await expect(section.getByRole("status").filter({ hasText: "تغییرات ذخیره" })).toBeVisible();
  await page.reload();
  expect((await payload())[0].location).toEqual(selected);
  await branch.getByRole("button", { name: "ویرایش موقعیت روی نقشه" }).click();
  await expect(marker).toBeVisible();

  const contact = await page.context().newPage();
  await contact.goto("/support");
  const publicBranch = contact.locator(`#branch-${original[0].id}`);
  const destination = `${selected.latitude},${selected.longitude}`;
  expect(new URL((await publicBranch.locator("iframe").getAttribute("src"))!).searchParams.get("q")).toBe(destination);
  expect(new URL((await publicBranch.getByRole("link", { name: /مسیریابی/ }).getAttribute("href"))!).searchParams.get("destination")).toBe(destination);

  // Repeated opening must clean up Leaflet, and choosing a point must work on touch-sized layouts.
  // Opening a new route in Next dev may refresh other tabs during compilation.
  await page.reload();
  await branch.getByRole("button", { name: "ویرایش موقعیت روی نقشه" }).click();
  await expect(marker).toBeVisible();
  await branch.getByRole("button", { name: "بستن نقشه" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await branch.getByRole("button", { name: "ویرایش موقعیت روی نقشه" }).click();
  await expect(marker).toBeVisible();
  await map.focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  await branch.getByRole("button", { name: "انتخاب مرکز نقشه" }).click();
  await expect.poll(async () => (await payload())[0].location).not.toEqual(selected);
  for (const dark of [false, true]) {
    await page.evaluate(value => document.documentElement.classList.toggle("dark", value), dark);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await branch.screenshot({ path: `/tmp/lapiran-admin-branch-map-${dark ? "dark" : "light"}.png` });
  }

  await branch.getByRole("button", { name: "حذف نقطه و استفاده از نشانی" }).click();
  await expect(marker).toHaveCount(0);
  await section.getByRole("button", { name: "ذخیره اطلاعات شعبه‌ها" }).click();
  await expect(section.getByRole("status").filter({ hasText: "تغییرات ذخیره" })).toBeVisible();
  await page.reload();
  expect((await payload())[0].location).toBeNull();
  await contact.reload();
  expect(new URL((await publicBranch.locator("iframe").getAttribute("src"))!).searchParams.get("q")).toBe(`ایران ${original[0].address}`);
  await contact.close();
});
