import { expect, test } from "@playwright/test";
// Opt in only on an isolated database and an already-running production build.
test.skip(process.env.PRODUCTION_SMOKE !== "true", "Requires the isolated production smoke fixture");
test("production health, Persian catalog, accessible checkout and admin protection", async ({ page, request }) => {
  const live = await request.get("/api/health/live");
  expect(live.status()).toBe(200);
  expect(live.headers()["cache-control"]).toContain("no-store");
  expect((await request.get("/api/health/ready")).status()).toBe(200);
  expect((await request.post("/api/admin/products", { data: {} })).status()).toBe(401);
  expect((await request.post("/api/payment/request", { data: { address: { city: "لامرد" }, items: [{ productId: "fixture", quantity: 1 }] } })).status()).toBe(503);
  expect((await (await request.get("/api/chat")).json()).enabled).toBe(true);
  const home = await page.goto("/");
  expect(home?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
  await page.goto("/product/release-smoke-laptop");
  await expect(page.getByRole("heading", { name: "لپ‌تاپ آزمایش انتشار", exact: true })).toBeVisible();
  const image = await request.get("/_next/image?url=%2Fimages%2Fhero%2Flaptop-2026.png&w=640&q=75");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/");
  const search = await request.get("/api/products/search?q=" + encodeURIComponent("آزمایش"));
  expect(search.status()).toBe(200);
  await page.addInitScript(() => {
    localStorage.setItem("lamerd-cart", JSON.stringify({ version: 0, state: { items: [{
      productId: "release-smoke-laptop", slug: "release-smoke-laptop", name: "لپ‌تاپ آزمایش انتشار", englishName: "Preview",
      brand: "ASUS", image: "", originalPrice: 12500000, finalPrice: 12500000, discountPercent: 0,
      stock: 3, warranty: "گارانتی", quantity: 1, giftWrap: false,
      specs: { cpu: "Intel", ram: "16", storage: "SSD", gpu: "Intel", screenSize: "15" },
    }] } }));
    localStorage.setItem("lamerd-checkout", JSON.stringify({ version: 0, state: {
      selectedDate: { dayName: "شنبه", dayNumber: "۱", monthName: "مهر", fullDate: "1405/07/01" },
      selectedSlot: "15-16", serviceType: "normal", shippingMethod: "tipax_cod", isLegalOrder: false,
      selectedAddress: { _id: "preview", receiverName: "آزمایش", receiverPhone: "09123456789", city: "لامرد", postalCode: "1234567890", address: "نشانی آزمایشی برای بررسی سایت" },
    } }));
  });
  await page.goto("/checkout/shipping");
  await expect(page.getByRole("heading", { name: "اطلاعات ارسال", exact: true })).toBeVisible();
  await page.goto("/checkout/payment");
  await expect(page.getByRole("heading", { name: "پرداخت سفارش", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "پرداخت امن با زرین‌پال", exact: true }).click();
  await expect(page.getByText(/پرداخت آنلاین هنوز فعال نشده/).first()).toBeVisible();
  expect((await request.get("/robots.txt")).status()).toBe(200);
  const manifest = await request.get("/manifest.json");
  expect((await manifest.json()).name).toBe("لامرد لپ‌تاپ");
  await page.goto("/cart");
  await expect(page.locator("main")).toBeVisible();
});
test("admin signs in with expiring cookie and old cookie cannot authenticate", async ({ page, context }) => {
  await context.addCookies([{ name: "lamerd_admin_session", value: "legacy-hash", url: process.env.PLAYWRIGHT_BASE_URL! }]);
  expect((await page.request.post("/api/admin/products", { data: {} })).status()).toBe(401);
  await page.goto("/admin/login");
  await page.getByLabel("رمز عبور مدیر").fill(process.env.ADMIN_E2E_PASSWORD!);
  await page.getByRole("button", { name: /ورود/ }).click();
  await expect(page).toHaveURL(/\/admin\/overview/);
  const session = (await context.cookies()).find(cookie => cookie.name === "lamerd_admin_session")!;
  expect(session.httpOnly).toBe(true);
  expect(session.secure).toBe(true);
  expect(session.sameSite).toBe("Lax");
  expect(session.value.split(".")).toHaveLength(2);
  const claims = JSON.parse(Buffer.from(session.value.split(".")[0], "base64url").toString());
  expect(claims.exp - claims.iat).toBe(7 * 86400);
});

test("signup and password login issue secure user sessions", async ({ page, context }) => {
  const mobile = `09${String(Date.now()).slice(-9)}`;
  const password = "release-only-password";
  await page.goto("/signup");
  await page.getByLabel("نام کاربری").fill("کاربر آزمایش انتشار");
  await page.getByLabel("شماره موبایل").fill(mobile);
  await page.getByLabel("رمز عبور", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ساخت حساب کاربری", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  let session = (await context.cookies()).find(cookie => cookie.name === "lamerd_user_session")!;
  expect(session.secure).toBe(true);
  expect(session.httpOnly).toBe(true);
  const claims = JSON.parse(Buffer.from(session.value.split(".")[0], "base64url").toString());
  expect(claims.exp - claims.iat).toBe(30 * 86400);
  await context.clearCookies();
  await page.goto("/login");
  await page.getByLabel("شماره موبایل").fill(mobile);
  await page.getByLabel("رمز عبور", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  session = (await context.cookies()).find(cookie => cookie.name === "lamerd_user_session")!;
  expect(session.httpOnly).toBe(true);
});
