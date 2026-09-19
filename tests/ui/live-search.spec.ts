import { expect, test } from "@playwright/test";

const product = {
  _id: "507f1f77bcf86cd799439011", name: "لپ‌تاپ ایسوس آزمایشی", slug: "search-test-laptop", brand: "ASUS",
  price: 25000000, finalPrice: 22500000, discountPercent: 10, stock: 2,
  images: ["/images/hero/laptop-2026.png"], colors: [], warranty: "۱۸ ماه گارانتی", badges: [], rating: 4.5,
  specs: { cpu: "Core i7", gpu: "RTX", ram: 16, storage: "SSD", screenSize: 15.6 },
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route("**/api/categories/tree", (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/products\?/, (route) => route.fulfill({ json: { products: [product], totalCount: 1, totalPages: 1, currentPage: 1 } }));
});

test("debounces typing, exposes keyboard selection and opens the product", async ({ page }) => {
  const queries: string[] = [];
  await page.route("**/api/products/search?**", (route) => {
    queries.push(new URL(route.request().url()).searchParams.get("q")!);
    return route.fulfill({ json: [product] });
  });
  await page.goto("/products");
  await page.clock.install();
  const input = page.getByRole("combobox", { name: "جستجوی محصولات" });
  await input.fill("as");
  await page.clock.runFor(150);
  await input.fill("asus");
  await page.clock.runFor(250);
  expect(queries).toEqual([]);
  await page.clock.runFor(100);
  await expect(page.getByRole("option")).toHaveCount(1);
  expect(queries).toEqual(["asus"]);
  await expect(page.getByRole("option")).toHaveAttribute("href", `/product/${product.slug}`);
  await input.press("ArrowDown");
  await expect(page.getByRole("option")).toHaveAttribute("aria-selected", "true");
  await input.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/product/${product.slug}$`));
});

test("new queries and clearing prevent stale suggestions; escape and blur dismiss", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let started!: () => void;
  const pending = new Promise<void>((resolve) => { started = resolve; });
  await page.route("**/api/products/search?**", async (route) => {
    const q = new URL(route.request().url()).searchParams.get("q");
    if (q === "old") { started(); await gate; }
    await route.fulfill({ json: [{ ...product, name: q === "old" ? "نتیجه قدیمی" : "نتیجه جدید" }] }).catch(() => {});
  });
  await page.goto("/products");
  const input = page.getByRole("combobox");
  await input.fill("old"); await pending;
  await input.fill("new");
  await expect(page.getByRole("option")).toContainText("نتیجه جدید");
  release();
  await expect(page.getByRole("option")).not.toContainText("نتیجه قدیمی");
  await input.press("Escape");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await input.focus();
  await page.getByRole("button", { name: "پاک کردن جستجو" }).click();
  await expect(input).toHaveValue("");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("empty and failed searches are distinct and retry recovers", async ({ page }) => {
  let status = 503;
  await page.route("**/api/products/search?**", (route) => route.fulfill({ status, json: status === 200 ? [] : { error: "private error" } }));
  await page.goto("/products");
  await page.getByRole("combobox").fill("missing");
  await expect(page.getByRole("button", { name: "تلاش دوباره" })).toBeVisible();
  await expect(page.getByText("محصولی پیدا نشد")).toHaveCount(0);
  status = 200;
  await page.getByRole("button", { name: "تلاش دوباره" }).click();
  await expect(page.getByText("محصولی پیدا نشد")).toBeVisible();
  await page.getByRole("link", { name: /همه نتایج برای/ }).click();
  await expect(page).toHaveURL(/\/products\?q=missing/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("missing");
});

test("mobile suggestions fit the viewport and pointer selection navigates", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/products/search?**", (route) => route.fulfill({ json: [product] }));
  await page.goto("/products");
  await page.getByRole("button", { name: "باز کردن جستجو" }).click();
  const input = page.getByRole("combobox", { name: "جستجوی محصولات" });
  await expect(input).toBeFocused();
  await input.fill("ایسوس");
  await expect(page.getByRole("option")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "/tmp/lamerd-search-mobile.png" });
  await page.getByRole("option").click();
  await expect(page).toHaveURL(new RegExp(`/product/${product.slug}$`));
});

test("Enter opens all results and cards retain cart behavior and white button text", async ({ page }) => {
  await page.route("**/api/products/search?**", (route) => route.fulfill({ json: [product] }));
  await page.goto("/products");
  const input = page.getByRole("combobox");
  await input.fill("ایسوس");
  await input.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ایسوس");
  const add = page.getByRole("button", { name: "افزودن به سبد خرید", exact: true });
  await expect(add).toHaveCSS("color", "rgb(255, 255, 255)");
  await add.click();
  await expect(page.getByRole("button", { name: "به سبد اضافه شد" })).toBeVisible();
  await expect(page.getByRole("link", { name: "سبد خرید (۱ کالا)" })).toBeVisible();
});
