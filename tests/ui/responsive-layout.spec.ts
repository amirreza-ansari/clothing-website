import { expect, test, type Page } from "@playwright/test";

const product = {
  _id: "507f1f77bcf86cd799439011", name: "لپ‌تاپ ایسوس مدل حرفه‌ای با رم ۱۶ گیگابایت", slug: "responsive-laptop", brand: "ASUS",
  price: 50000000, finalPrice: 45000000, discountPercent: 10, stock: 3,
  images: ["/images/hero/laptop-2026.png"], colors: [], categoryId: "507f1f77bcf86cd799439012",
  specs: { cpu: "Core i7", gpu: "RTX", ram: 16, storage: "SSD", screenSize: 15.6 },
  warranty: "گارانتی اصالت", badges: [], rating: 4.5, pricing: { mode: "fixed" }, createdAt: "", updatedAt: "",
};

async function mockStorefront(page: Page) {
  await page.route("**/api/chat", route => route.fulfill({ json: { enabled: false } }));
  await page.route("**/api/categories/tree", route => route.fulfill({ json: Array.from({ length: 8 }, (_, i) => ({
    _id: `category-${i}`, name: `دسته‌بندی ${i + 1}`, slug: `category-${i}`, icon: "Laptop", children: [],
  })) }));
  await page.route("**/api/products/featured**", route => route.fulfill({ json: Array.from({ length: 6 }, (_, i) => ({ ...product, _id: `${product._id.slice(0, -1)}${i}` })) }));
}

for (const width of [320, 390, 768, 1366]) {
  test(`storefront fits ${width}px with usable banner and product rails`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mockStorefront(page);
    await page.goto("/");
    await expect(page.locator("main article").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const hero = page.getByRole("region", { name: "بنرهای فروشگاه" });
    const frame = (await hero.boundingBox())!;
    if (width < 640) expect(frame.height).toBeLessThanOrEqual(260);
    const slide = hero.locator('[aria-roledescription="slide"][aria-hidden="false"]');
    const title = (await slide.getByRole("heading").boundingBox())!;
    const cta = (await slide.getByRole("link").boundingBox())!;
    expect(title.y).toBeGreaterThanOrEqual(frame.y);
    expect(cta.y + cta.height).toBeLessThanOrEqual(frame.y + frame.height - 32);
    expect(cta.height).toBeGreaterThanOrEqual(44);
    await expect(slide.locator("img")).toHaveCSS("object-fit", "cover");
    for (const inactive of await hero.locator('[aria-roledescription="slide"][aria-hidden="true"]').all()) {
      await expect(inactive).toHaveAttribute("inert", "");
    }

    const deals = page.getByLabel("فهرست افقی پیشنهادهای شگفت‌انگیز", { exact: true });
    if (width < 1024) {
      expect(await deals.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
      await deals.evaluate(el => { el.scrollLeft = -el.scrollWidth; });
      await expect.poll(() => deals.evaluate(el => Math.abs(el.scrollLeft))).toBeGreaterThan(100);
    }
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("mobile hero supports RTL swipes, accessible slide controls, and pausing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockStorefront(page);
  await page.goto("/");
  const hero = page.getByRole("region", { name: "بنرهای فروشگاه" });
  const slides = hero.locator('[aria-roledescription="slide"]');
  test.skip(await slides.count() < 2, "Requires at least two configured banners");
  await hero.getByRole("button", { name: "توقف پخش خودکار" }).click();
  await expect(hero.getByRole("button", { name: "پخش خودکار اسلایدها" })).toBeVisible();
  await hero.evaluate(element => {
    const start = new Touch({ identifier: 1, target: element, clientX: 80, clientY: 220 });
    const end = new Touch({ identifier: 1, target: element, clientX: 240, clientY: 225 });
    element.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [start], changedTouches: [start] }));
    element.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [end] }));
  });
  await expect(slides.nth(1)).toHaveAttribute("aria-hidden", "false");
  await hero.getByRole("button", { name: "رفتن به اسلاید ۱", exact: true }).click();
  await expect(slides.first()).toHaveAttribute("aria-hidden", "false");
});

test("desktop admin sidebar can reach the final navigation items and logout", async ({ page }) => {
  test.skip(!process.env.ADMIN_E2E_PASSWORD, "Requires the local admin password; this test only reads pages");
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  const sidebar = page.locator("aside").first();
  expect(await sidebar.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await sidebar.hover();
  await page.mouse.wheel(0, 1200);
  await expect(sidebar.getByRole("button", { name: "خروج از مدیریت" })).toBeInViewport();
  await expect(sidebar.getByRole("link", { name: "تنظیمات فروشگاه" })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await sidebar.getByRole("link", { name: "تنظیمات فروشگاه" }).focus();
  await expect(sidebar.getByRole("link", { name: "تنظیمات فروشگاه" })).toBeFocused();
});

test("narrow checkout keeps the save button and bottom action within reach", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mockStorefront(page);
  await page.route("**/api/cart/products?**", route => route.fulfill({ json: [{ ...product, _id: `${product._id.slice(0, -1)}0` }] }));
  await page.goto("/");
  await page.locator("main article").first().getByRole("button", { name: "افزودن به سبد خرید", exact: true }).click();
  await page.goto("/checkout/shipping");
  const save = page.getByRole("button", { name: "ذخیره آدرس", exact: true });
  await expect(save).toBeVisible();
  expect((await save.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const action = page.getByRole("button", { name: "تکمیل اطلاعات ارسال", exact: true });
  await expect(action).toBeVisible();
  const bounds = (await action.boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
});

test("mobile filters have a reachable results action and restore page scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mockStorefront(page);
  await page.route("**/api/products?**", route => route.fulfill({ json: { products: [product], totalCount: 1, totalPages: 1, currentPage: 1 } }));
  await page.goto("/products");
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  const drawer = page.getByRole("dialog");
  const results = drawer.getByRole("button", { name: "مشاهده محصولات", exact: true });
  await expect(results).toBeInViewport();
  await results.click();
  await expect(drawer).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});
