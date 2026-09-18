import { expect, test } from "@playwright/test";

const categories = [
  {
    _id: "laptop", name: "لپ‌تاپ", slug: "laptop", icon: "laptop",
    children: [
      { _id: "gaming", name: "لپ‌تاپ گیمینگ", slug: "gaming", icon: null, children: [
        { _id: "asus", name: "ایسوس", slug: "asus", icon: null },
      ] },
      { _id: "office", name: "لپ‌تاپ اداری", slug: "office", icon: null },
    ],
  },
  {
    _id: "accessories", name: "لوازم جانبی", slug: "accessories", icon: "Cable",
    children: [{ _id: "mouse", name: "ماوس و کیبورد", slug: "mouse", icon: null }],
  },
  { _id: "monitor", name: "مانیتور", slug: "monitor", icon: "UnknownIcon", children: [] },
];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/categories/tree", (route) => route.fulfill({ json: categories }));
});

test("hover switches category columns, keeps nested links reachable, and dismisses outside", async ({ page }) => {
  await page.goto("/support");
  const trigger = page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true });
  await trigger.hover();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("link", { name: "ایسوس", exact: true })).toHaveAttribute("href", "/category/asus");
  await page.getByRole("tab", { name: "لوازم جانبی", exact: true }).hover();
  await expect(panel.getByRole("link", { name: "ماوس و کیبورد", exact: true })).toHaveAttribute("href", "/category/mouse");
  await expect(panel.getByRole("link", { name: "ایسوس", exact: true })).toHaveCount(0);
  await panel.getByRole("link", { name: "ماوس و کیبورد", exact: true }).hover();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.mouse.move(10, 800);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.hover();
  await page.mouse.click(10, 800);
  await expect(panel).toHaveCount(0);
});

test("keyboard can open, switch categories, follow links, and dismiss with Escape", async ({ page }) => {
  await page.goto("/support");
  const trigger = page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("tab", { name: "لپ‌تاپ", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("tab", { name: "لوازم جانبی", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(page.getByRole("tabpanel").getByRole("link", { name: /محصولات مانیتور را ببینید/ })).toHaveAttribute("href", "/category/monitor");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await page.getByRole("tabpanel").getByRole("link", { name: "راهنمای خرید", exact: true }).click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "لامرد لپ‌تاپ انتخاب هوشمند، خرید آسان" }).focus();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("menu fits short desktop viewports and leaves the mobile menu usable", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 560 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/support");
  await page.getByRole("button", { name: "تغییر به حالت تاریک" }).click();
  await page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true }).hover();
  await expect(page.getByRole("tabpanel")).toBeVisible();
  const menu = page.locator("#store-category-menu");
  const box = await menu.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(560);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await menu.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "باز کردن منوی فروشگاه" }).click();
  await expect(page.locator("header").getByRole("link", { name: "لپ‌تاپ", exact: true })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("category errors can retry and an empty catalog still offers browsing", async ({ page }) => {
  let recovered = false;
  await page.route("**/api/categories/tree", (route) => route.fulfill(recovered
    ? { json: [] }
    : { status: 503, json: { error: "unavailable" } }));
  await page.goto("/support");
  await page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true }).hover();
  const menu = page.locator("#store-category-menu");
  await expect(menu.getByRole("alert")).toBeVisible();
  recovered = true;
  await menu.getByRole("button", { name: "تلاش دوباره" }).click();
  await expect(menu.getByText("هنوز دسته‌بندی‌ای ثبت نشده است.")).toBeVisible();
  await expect(menu.getByRole("link", { name: "مشاهده همه محصولات" })).toHaveAttribute("href", "/products");
});
