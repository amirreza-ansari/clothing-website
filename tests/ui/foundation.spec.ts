import { expect, test, type Page } from "@playwright/test";

const product = {
  _id: "507f1f77bcf86cd799439011", name: "لپ‌تاپ آزمایشی", slug: "test-laptop", brand: "ASUS",
  price: 12500000, finalPrice: 12500000, discountPercent: 0, stock: 2, images: [], colors: [],
  categoryId: "507f1f77bcf86cd799439012", specs: { cpu: "Core i7", gpu: "RTX", ram: 16, storage: "SSD", screenSize: 15.6 },
  warranty: "گارانتی اصالت", badges: [], rating: 4, pricing: { mode: "fixed" }, createdAt: "", updatedAt: "",
};

async function mockCategories(page: Page) {
  await page.route("**/api/categories/tree", (route) => route.fulfill({ json: [] }));
}

const listing = (name: string, currentPage = 1) => ({ products: [{ ...product, name }], totalCount: 2, totalPages: 2, currentPage });

test("shows shaped loading before rendering Persian RTL product cards", async ({ page }) => {
  await mockCategories(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/products/featured**", async (route) => { await gate; await route.fulfill({ json: [product] }); });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("status").filter({ hasText: "در حال بارگذاری محصولات" })).toHaveCount(3);
  await page.screenshot({ path: "/tmp/lamerd-loading-desktop.png", fullPage: true, caret: "initial" });
  release();
  await expect(page.getByRole("heading", { name: product.name })).toHaveCount(3);
  await expect(page.getByText("۱۲٬۵۰۰٬۰۰۰ تومان").first()).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
});

test("failed product requests show a retry and never pretend the catalog is empty", async ({ page }) => {
  await mockCategories(page);
  let recovered = false;
  await page.route("**/api/products/featured**", (route) => route.fulfill(recovered ? { json: [product] } : { status: 503, json: { error: "private database details" } }));
  await page.goto("/");
  const popular = page.locator("section").filter({ has: page.getByRole("heading", { name: "محبوب‌ترین لپ‌تاپ‌ها" }) });
  await expect(popular.getByRole("alert")).toBeVisible();
  await expect(page.getByText("private database details")).toHaveCount(0);
  recovered = true;
  await popular.getByRole("button", { name: "تلاش دوباره" }).click();
  await expect(popular.getByRole("heading", { name: product.name })).toBeVisible();
  await expect(popular.getByRole("alert")).toHaveCount(0);
});

test("filter changes cancel stale results and pagination loads the next page", async ({ page }) => {
  await mockCategories(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let cheapestStarted!: () => void;
  const started = new Promise<void>((resolve) => { cheapestStarted = resolve; });
  await page.route("**/api/products**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("sort") === "cheapest") {
      cheapestStarted(); await gate;
      await route.fulfill({ json: listing("نتیجه قدیمی") }).catch(() => {}); return;
    }
    await route.fulfill({ json: listing(url.searchParams.get("page") === "2" ? "صفحه دوم" : "نتیجه جدید", Number(url.searchParams.get("page") ?? 1)) });
  });
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "نتیجه جدید" })).toBeVisible();
  await page.getByRole("button", { name: "ارزان‌ترین", exact: true }).click();
  await started;
  await expect(page.getByRole("status").filter({ hasText: "در حال بارگذاری محصولات" })).toBeVisible();
  await page.getByRole("button", { name: "جدیدترین", exact: true }).click();
  await expect(page.getByRole("heading", { name: "نتیجه جدید" })).toBeVisible();
  release();
  await expect(page.getByRole("heading", { name: "نتیجه قدیمی" })).toHaveCount(0);
  await page.getByRole("button", { name: "بعدی", exact: true }).click();
  await expect(page.getByRole("heading", { name: "صفحه دوم" })).toBeVisible();
  await expect(page.getByRole("button", { name: "بعدی", exact: true })).toBeDisabled();
});

test("mobile reduced-motion loading stays within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockCategories(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/products/featured**", async (route) => { await gate; await route.fulfill({ json: [] }); });
  await page.goto("/");
  await expect(page.locator(".skeleton").first()).toBeVisible();
  expect(await page.locator(".skeleton").first().evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe("none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "/tmp/lamerd-loading-mobile.png", fullPage: true, caret: "initial" });
  release();
  await expect(page.getByText("هنوز محصولی در این بخش موجود نیست.")).toHaveCount(2);
});

test("malformed product payloads are recoverable and unavailable products cannot be added", async ({ page }) => {
  await mockCategories(page);
  let recovered = false;
  await page.route("**/api/products**", (route) => route.fulfill({ json: recovered ? { products: [{ ...product, stock: 0 }], totalCount: 1, totalPages: 1, currentPage: 1 } : { products: null } }));
  await page.goto("/products");
  await expect(page.getByRole("alert").filter({ hasText: "دریافت اطلاعات انجام نشد" })).toBeVisible();
  recovered = true;
  await page.getByRole("button", { name: "تلاش دوباره" }).click();
  await expect(page.getByRole("button", { name: "ناموجود", exact: true })).toBeDisabled();
});

test("corrupt saved cart recovers without an endless loader", async ({ page }) => {
  await mockCategories(page);
  await page.addInitScript(() => { localStorage.setItem("lamerd-cart", "{broken"); });
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "سبد خرید", exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "در حال آماده‌سازی سبد خرید" })).toHaveCount(0);
  await expect(page.getByText(/سبد خرید شما خالی/)).toBeVisible();
});

test("broken product images settle into a usable fallback", async ({ page }) => {
  await mockCategories(page);
  await page.route("**/api/products**", (route) => route.fulfill({ json: { ...listing("محصول با تصویر خراب"), products: [{ ...product, images: ["https://storage-public.amirrezaansari.com/missing-image.jpg"] }] } }));
  await page.route("**/_next/image?**", (route) => route.fulfill({ status: 404, body: "missing" }));
  await page.route("https://storage-public.amirrezaansari.com/missing-image.jpg", (route) => route.fulfill({ status: 404, body: "missing" }));
  await page.goto("/products");
  await expect(page.getByText("تصویر در دسترس نیست")).toBeVisible();
  await expect(page.getByRole("button", { name: "افزودن به سبد خرید", exact: true })).toBeEnabled();
});

test("product images recover from a rejected optimizer using the original storage image", async ({ page }) => {
  await mockCategories(page);
  const original = "https://storage-public.amirrezaansari.com/products/test.webp";
  await page.route("**/api/products**", (route) => route.fulfill({ json: { ...listing(product.name), products: [{ ...product, images: [original] }] } }));
  let optimizedRequests = 0;
  let originalRequests = 0;
  await page.route("**/_next/image?**", (route) => {
    optimizedRequests++;
    return route.fulfill({ status: 400, body: '"url" parameter is not allowed' });
  });
  await page.route(original, (route) => {
    originalRequests++;
    return route.fulfill({ path: "public/images/hero/laptop-2026.png", contentType: "image/png" });
  });
  await page.goto("/products");
  const image = page.getByRole("img", { name: product.name, exact: true });
  await expect(image).toHaveAttribute("src", original);
  await expect(image).not.toHaveAttribute("srcset");
  await expect(image).toHaveCSS("opacity", "1");
  expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  expect(optimizedRequests).toBeGreaterThan(0);
  expect(originalRequests).toBe(1);
  await expect(page.getByText("تصویر در دسترس نیست")).toHaveCount(0);
});

test("product images keep optimized delivery when it succeeds", async ({ page }) => {
  await mockCategories(page);
  const original = "https://storage-public.amirrezaansari.com/products/test.webp";
  await page.route("**/api/products**", (route) => route.fulfill({ json: { ...listing(product.name), products: [{ ...product, images: [original] }] } }));
  await page.route("**/_next/image?**", (route) => route.fulfill({ path: "public/images/hero/laptop-2026.png", contentType: "image/png" }));
  let originalRequests = 0;
  await page.route(original, (route) => { originalRequests++; return route.abort(); });
  await page.goto("/products");
  const image = page.getByRole("img", { name: product.name, exact: true });
  await expect(image).toHaveCSS("opacity", "1");
  expect(new URL((await image.getAttribute("src"))!, page.url()).pathname).toBe("/_next/image");
  expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  expect(originalRequests).toBe(0);
});

test("malformed checkout requests get safe validation responses", async ({ request }) => {
  for (const value of [null, { orderId: 42 }, { orderId: "invalid-id" }]) {
    const response = await request.post("/api/checkout/verify", { data: value });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).not.toContain("MongoDB");
  }
  const response = await request.post("/api/payment/request", { data: {} });
  if (response.status() === 503) {
    expect((await response.json()).error).toContain("ثبت سفارش در حال حاضر فعال نیست");
  } else {
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toContain("سبد خرید و نشانی تحویل الزامی است");
  }
});

test("brand directory opens the selected catalog filter", async ({ page }) => {
  await mockCategories(page);
  let brand = "";
  await page.route("**/api/products**", route => {
    brand = new URL(route.request().url()).searchParams.get("brands") ?? "";
    return route.fulfill({ json: listing("محصول ایسوس") });
  });
  const response = await page.goto("/brands");
  expect(response?.status()).toBe(200);
  await page.getByRole("link", { name: "ایسوس مشاهده محصولات", exact: true }).click();
  await expect(page.getByRole("heading", { name: "محصول ایسوس" })).toBeVisible();
  expect(brand).toBe("asus");
});

test("blog has readable articles and unknown articles use the not-found page", async ({ page }) => {
  await mockCategories(page);
  await page.goto("/blog");
  await page.getByRole("link", { name: "پیش از خرید لپ‌تاپ چه چیزهایی را مشخص کنیم؟", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "کارهای روزمره خود را بنویسید" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "وبلاگ", exact: true }).first()).toBeVisible();
  await page.goto("/blog/not-an-article");
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("پیش از خرید لپ‌تاپ چه چیزهایی را مشخص کنیم؟");
  await expect(page.getByText("کارهای روزمره خود را بنویسید")).toHaveCount(0);
});

test("support answers payment questions on mobile without overflowing", async ({ page }) => {
  await mockCategories(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/support");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "پشتیبانی و راهنمای خرید" })).toBeVisible();
  await page.getByText("وجه کسر شده اما تأیید پرداخت نمی‌بینم؛ چه کنم؟", { exact: true }).click();
  await expect(page.getByText(/بلافاصله پرداخت را تکرار نکنید/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("fulfillment recovery rejects unauthenticated calls", async ({ request }) => {
  const response = await request.post("/api/cron/fulfillment");
  expect(response.status()).toBe(401);
});
