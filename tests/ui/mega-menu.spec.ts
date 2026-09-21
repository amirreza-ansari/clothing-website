import { expect, test } from "@playwright/test";

const categories = [
  {
    _id: "laptop", name: "لپ‌تاپ", slug: "laptop", icon: "laptop", showOnHome: false,
    children: [
      { _id: "gaming", name: "لپ‌تاپ گیمینگ", slug: "gaming", icon: null, showOnHome: false, children: [
        { _id: "asus", name: "ایسوس", slug: "asus", icon: null, showOnHome: false },
      ] },
      { _id: "office", name: "لپ‌تاپ اداری", slug: "office", icon: null, showOnHome: true },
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

test("homepage visibility only filters the category strip, not the mega menu", async ({ page }) => {
  await page.goto("/");
  const strip = page.getByLabel("فهرست افقی دسته‌بندی‌ها", { exact: true });
  await expect(strip.getByRole("link", { name: "لپ‌تاپ اداری", exact: true })).toBeVisible();
  await expect(strip.getByRole("link", { name: "مانیتور", exact: true })).toBeVisible();
  for (const name of ["لپ‌تاپ", "لپ‌تاپ گیمینگ", "ایسوس"]) {
    await expect(strip.getByRole("link", { name, exact: true })).toHaveCount(0);
  }

  await page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true }).hover();
  await expect(page.getByRole("tab", { name: "لپ‌تاپ", exact: true })).toBeVisible();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("link", { name: "لپ‌تاپ گیمینگ", exact: true })).toBeVisible();
  await expect(panel.getByRole("link", { name: "ایسوس", exact: true })).toBeVisible();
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
  await page.getByRole("link", { name: "لپ ایران انتخاب هوشمند، خرید آسان" }).focus();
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
  await expect(page.getByRole("dialog").locator("summary").filter({ hasText: /^لپ‌تاپ$/ })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe("mobile drawer", () => {
  test.use({ isMobile: true, hasTouch: true });

  test("touch browsing exposes all three levels and closes after choosing a category", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/support");
    await expect(page.locator("header").getByText("لپ ایران", { exact: true })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "جستجوی محصولات" })).toBeVisible();
    const trigger = page.getByRole("button", { name: "باز کردن منوی فروشگاه" });
    const headerHeight = await page.locator("header").evaluate((element) => element.clientHeight);
    await trigger.tap();
    const drawer = page.getByRole("dialog");
    await drawer.locator("summary").filter({ hasText: /^لپ‌تاپ$/ }).tap();
    await expect(drawer.getByRole("link", { name: "همه محصولات لپ‌تاپ", exact: true })).toHaveAttribute("href", "/category/laptop");
    await drawer.locator("summary").filter({ hasText: /^لپ‌تاپ گیمینگ$/ }).tap();
    await expect(drawer.getByRole("link", { name: "همه محصولات لپ‌تاپ گیمینگ" })).toHaveAttribute("href", "/category/gaming");
    const leaf = drawer.getByRole("link", { name: "ایسوس", exact: true });
    await expect(leaf).toHaveAttribute("href", "/category/asus");
    await expect(page).toHaveURL(/\/support$/);
    expect(await page.locator("header").evaluate((element) => element.clientHeight)).toBe(headerHeight);
    await leaf.tap();
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/\/category\/asus$/);
  });

  test("traps focus, locks the page, and dismisses with Escape, backdrop, and same-page links", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/support");
    const trigger = page.getByRole("button", { name: "باز کردن منوی فروشگاه" });
    await trigger.tap();
    const drawer = page.getByRole("dialog");
    const close = drawer.getByRole("button", { name: "بستن منوی فروشگاه" });
    await expect(close).toBeFocused();
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    await close.press("Shift+Tab");
    await expect(drawer.getByRole("button", { name: "تغییر به حالت تاریک" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await trigger.tap();
    await page.touchscreen.tap(8, 300);
    await expect(drawer).toHaveCount(0);
    await trigger.tap();
    await drawer.getByRole("link", { name: "پشتیبانی", exact: true }).tap();
    await expect(drawer).toHaveCount(0);
    await expect(page).toHaveURL(/\/support$/);
  });

  test("fits narrow and short screens, scrolls long menus, and releases the page at desktop size", async ({ page }) => {
    const longCategories = Array.from({ length: 18 }, (_, index) => ({
      _id: `category-${index}`, name: `دسته‌بندی ${index.toLocaleString("fa-IR")}`, slug: `category-${index}`, icon: null,
    }));
    await page.route("**/api/categories/tree", (route) => route.fulfill({ json: longCategories }));
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 768, height: 1024 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/support");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByRole("button", { name: "باز کردن منوی فروشگاه" }).tap();
      const drawer = page.getByRole("dialog");
      await expect(drawer).toHaveCSS("animation-name", "none");
      const box = await drawer.boundingBox();
      expect(box!.height).toBeLessThanOrEqual(viewport.height);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
      const lastCategory = drawer.getByRole("link", { name: "دسته‌بندی ۱۷", exact: true });
      await lastCategory.scrollIntoViewIfNeeded();
      await expect(lastCategory).toBeInViewport();
      await expect(drawer.getByRole("button", { name: "بستن منوی فروشگاه" })).toBeInViewport();
      const theme = drawer.getByRole("button", { name: "تغییر به حالت تاریک" });
      await expect(theme).toBeInViewport();
      await theme.tap();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await drawer.getByRole("button", { name: "تغییر به حالت روشن" }).tap();
      expect(await page.evaluate(() => scrollY)).toBe(0);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(drawer).toHaveCount(0);
      await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
      await page.setViewportSize(viewport);
      await expect(drawer).toHaveCount(0);
    }
  });

  test("loading, retry, and empty categories retain navigation and an exit", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    let recovered = false;
    await page.route("**/api/categories/tree", async (route) => {
      await pending;
      await route.fulfill(recovered ? { json: [] } : { status: 503, json: { error: "unavailable" } });
    });
    await page.goto("/support");
    await page.getByRole("button", { name: "باز کردن منوی فروشگاه" }).tap();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("در حال بارگذاری دسته‌بندی‌ها", { exact: false })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "ورود / ثبت نام" })).toBeVisible();
    release();
    await expect(drawer.getByRole("alert")).toBeVisible();
    recovered = true;
    await drawer.getByRole("button", { name: "تلاش دوباره" }).tap();
    await expect(drawer.getByText("هنوز دسته‌بندی‌ای ثبت نشده است.")).toBeVisible();
    await expect(drawer.getByRole("link", { name: "همه محصولات", exact: true })).toHaveAttribute("href", "/products");
    await drawer.getByRole("button", { name: "بستن منوی فروشگاه" }).tap();
    await expect(drawer).toHaveCount(0);
  });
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
