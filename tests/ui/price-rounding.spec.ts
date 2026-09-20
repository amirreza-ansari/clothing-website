import { expect, test } from "@playwright/test";

// Requires scripts/admin-ui-seed.ts in an isolated local test database.
test("editing rounding keeps discounted storefront and persisted cart prices consistent", async ({ page }) => {
  test.skip(process.env.PRICE_ROUNDING_UI_TEST !== "1" || !process.env.ADMIN_E2E_PASSWORD,
    "Requires PRICE_ROUNDING_UI_TEST=1 and an isolated seeded admin server");
  test.setTimeout(120000);
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/);
  const { products } = await (await page.request.get("/api/admin/products")).json();
  const fixture = products.find((product: { slug: string }) => product.slug === "test-product-1");
  expect(fixture).toBeTruthy();
  await page.route("**/api/admin/pricing", (route) => route.fulfill({ json: { rates: {} } }));
  await page.route("**/api/admin/blog/generations**", (route) => route.fulfill({ json: { available: false, generation: null } }));
  await page.goto(`/admin/products/${fixture._id}`);
  await page.getByLabel("قیمت ثابت (تومان)", { exact: true }).fill("98743533");
  await page.getByLabel("درصد تخفیف", { exact: true }).fill("7");
  await page.getByLabel("تعداد صفرهای گرد کردن قیمت").selectOption("2");
  const toman = (amount: number) => `${amount.toLocaleString("fa-IR")} تومان`;
  await expect(page.locator("#product-pricing")).toContainText(toman(91831500));
  const saved = page.waitForResponse((response) => response.url().endsWith(`/api/admin/products/${fixture._id}`) && response.request().method() === "PATCH");
  await page.getByRole("button", { name: "به‌روزرسانی محصول", exact: true }).click();
  expect((await saved).status()).toBe(200);
  await expect(page).toHaveURL(/admin\/products$/);
  await expect(page.getByText(toman(91831500), { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await page.goto(`/admin/products/${fixture._id}`);
  await expect(page.getByLabel("تعداد صفرهای گرد کردن قیمت")).toHaveValue("2");
  await expect(page.locator("#product-pricing")).toContainText(toman(91831500));
  await page.goto(`/product/${fixture.slug}`);
  await expect(page.getByText((91831500).toLocaleString("fa-IR"), { exact: true }).first()).toBeVisible();

  // Simulate a cart saved before this fix, with the unrounded discounted price.
  await page.evaluate((product) => {
    localStorage.setItem("lamerd-cart", JSON.stringify({ state: { items: [{
      productId: product._id, slug: product.slug, name: product.name, englishName: product.name,
      brand: product.brand, image: "", originalPrice: 98743500, finalPrice: 91831455, discountPercent: 7,
      stock: product.stock, warranty: product.warranty, quantity: 1, giftWrap: true,
      specs: { cpu: "", ram: "", storage: "", gpu: "", screenSize: "" },
    }] }, version: 0 }));
  }, fixture);
  await page.goto("/cart");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("lamerd-cart")!).state.items[0].finalPrice)).toBe(91831500);
  await expect(page.getByText(toman(91831500), { exact: true }).filter({ visible: true }).first()).toBeVisible();
  const item = await page.evaluate(() => JSON.parse(localStorage.getItem("lamerd-cart")!).state.items[0]);
  expect(item.quantity).toBe(1);
  expect(item.giftWrap).toBe(true);
});
