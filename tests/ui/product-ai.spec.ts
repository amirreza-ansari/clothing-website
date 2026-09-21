import { expect, test, type Page } from "@playwright/test";

// Run only against an isolated server seeded by scripts/admin-ui-seed.ts.
const enabled = process.env.PRODUCT_AI_UI_TEST === "1" && process.env.ADMIN_E2E_PASSWORD;
test.describe("product AI assistance", () => {
  test.skip(!enabled, "Requires PRODUCT_AI_UI_TEST=1 and an isolated seeded admin server");
  async function openForm(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
    await page.route("**/api/admin/pricing", (route) => route.fulfill({ json: { rates: {} } }));
    await page.route("**/api/admin/blog/generations**", (route) => route.fulfill({ json: { available: false, generation: null } }));
    await page.route("**/api/admin/products/ai/images", (route) => route.fulfill({ json: { images: [], warnings: ["تصویری پیدا نشد؛ تصویر را دستی اضافه کنید."] } }));
    await page.goto("/admin/products/new");
  }

  test("URL import automatically copies images, retries failures, avoids duplicates and restores the original form", async ({ page }) => {
    test.setTimeout(90000);
    expect((await page.request.post("/api/admin/products/ai/import", { data: { url: "https://www.lenovo.com/product/t14" } })).status()).toBe(401);
    await openForm(page);
    expect((await page.request.post("/api/admin/products/ai/import", { data: { url: "https://127.0.0.1/" } })).status()).toBe(400);
    expect((await page.request.post("/api/admin/products/ai/import", { data: {}, headers: { origin: "https://untrusted.invalid" } })).status()).toBe(403);
    await page.getByLabel("نام محصول", { exact: true }).fill("نام قبلی");
    await page.getByLabel("قیمت ثابت (تومان)", { exact: true }).fill("42000000");
    const categoryId = await page.locator('#categoryId option').filter({ hasText: /^لپ‌تاپ$/ }).getAttribute("value");
    const sourceUrl = "https://www.lenovo.com/product/t14";
    const photos = ["https://www.lenovo.com/front.jpg", "https://www.lenovo.com/back.jpg"];
    let saves = 0;
    page.on("request", (request) => { if (request.url().endsWith("/api/admin/products") && request.method() === "POST") saves++; });
    await page.route("**/api/admin/products/ai/import", (route) => {
      expect(route.request().postDataJSON()).toEqual({ url: sourceUrl });
      return route.fulfill({ json: { fields: { name: "لپ‌تاپ لنوو T14", slug: "lenovo-t14", categoryId, brand: "Lenovo", ram: "16",
        attributes: [{ label: "وزن", value: "۱٫۳۶ کیلوگرم" }] }, sourceUrl, images: photos, warnings: ["مدل را بررسی کنید."] } });
    });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const attempts: string[] = [];
    await page.route("**/api/admin/product-images/import", async (route) => {
      const url = route.request().postDataJSON().url;
      attempts.push(url);
      await gate;
      if (url === photos[1] && attempts.filter((item) => item === url).length === 1)
        return route.fulfill({ status: 422, json: { error: "تصویر دریافت نشد." } });
      return route.fulfill({ status: 201, json: { image: { url: `/images/hero/laptop-2026.png?photo=${photos.indexOf(url)}` } } });
    });
    await page.getByLabel("نشانی صفحه محصول", { exact: true }).fill(sourceUrl);
    await page.getByRole("button", { name: "دریافت مشخصات و تصاویر از لینک", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "در حال ذخیره تصویر" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ایجاد محصول", exact: true })).toBeDisabled();
    await expect(page.getByLabel("نام محصول", { exact: true })).toBeDisabled();
    release();
    await expect(page.getByRole("alert").filter({ hasText: "دریافت ۱ تصویر" })).toBeVisible();
    await expect(page.locator("#product-images img")).toHaveCount(1);
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("لپ‌تاپ لنوو T14");
    await expect(page.getByLabel("قیمت ثابت (تومان)", { exact: true })).toHaveValue("42000000");
    await expect(page.getByLabel("مقدار ویژگی ۱", { exact: true })).toHaveValue("۱٫۳۶ کیلوگرم");
    await expect(page.getByRole("link", { name: "مشاهده صفحه منبع محصول" })).toHaveAttribute("href", sourceUrl);
    await page.getByRole("button", { name: "تلاش دوباره برای تصاویر ناموفق" }).click();
    await expect(page.locator("#product-images img")).toHaveCount(2);
    await expect(page.getByRole("button", { name: "تلاش دوباره برای تصاویر ناموفق" })).toHaveCount(0);
    expect(attempts).toEqual([photos[0], photos[1], photos[1]]);
    await page.getByRole("button", { name: "دریافت مشخصات و تصاویر از لینک", exact: true }).click();
    await expect(page.getByRole("button", { name: "دریافت مشخصات و تصاویر از لینک", exact: true })).toBeEnabled();
    await expect(page.locator("#product-images img")).toHaveCount(2);
    expect(attempts).toHaveLength(3);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    await page.screenshot({ path: "/tmp/lapiran-product-url-import-mobile.png", fullPage: true });
    await page.getByRole("button", { name: "بازگردانی فرم قبل از تکمیل هوشمند" }).click();
    // The last import snapshot includes images from the first successful import.
    await expect(page.locator("#product-images img")).toHaveCount(2);
    expect(saves).toBe(0);
  });

  test("URL import failure preserves manual edits and undo removes newly imported images", async ({ page }) => {
    await openForm(page);
    await page.getByLabel("نام محصول", { exact: true }).fill("محصول اولیه");
    await page.getByRole("button", { name: /^افزودن ویژگی/ }).click();
    await page.getByLabel("نام ویژگی ۱", { exact: true }).fill("ویژگی اولیه");
    await page.getByLabel("مقدار ویژگی ۱", { exact: true }).fill("مقدار اولیه");
    const sourceUrl = "https://www.asus.com/product/laptop";
    let failed = true;
    await page.route("**/api/admin/products/ai/import", (route) => route.fulfill(failed
      ? { status: 422, json: { error: "خواندن صفحه محصول ممکن نشد." } }
      : { json: { fields: { name: "محصول واردشده", attributes: [{ label: "وزن", value: "۱ کیلوگرم" }] },
        images: ["https://www.asus.com/photo.jpg"], sourceUrl, warnings: [] } }));
    await page.route("**/api/admin/product-images/import", (route) => route.fulfill({ status: 201, json: { image: { url: "/images/hero/laptop-2026.png" } } }));
    await page.getByLabel("نشانی صفحه محصول", { exact: true }).fill(sourceUrl);
    const button = page.getByRole("button", { name: "دریافت مشخصات و تصاویر از لینک", exact: true });
    await button.click();
    await expect(page.getByRole("alert").filter({ hasText: "خواندن صفحه" })).toBeVisible();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("محصول اولیه");
    await expect(page.getByLabel("مقدار ویژگی ۱", { exact: true })).toHaveValue("مقدار اولیه");
    failed = false;
    await button.click();
    await expect(page.locator("#product-images img")).toHaveCount(1);
    await expect(button).toBeEnabled();
    await page.getByRole("button", { name: "بازگردانی فرم قبل از تکمیل هوشمند" }).click();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("محصول اولیه");
    await expect(page.getByLabel("مقدار ویژگی ۱", { exact: true })).toHaveValue("مقدار اولیه");
    await expect(page.locator("#product-images img")).toHaveCount(0);
  });

  test("protects the endpoint and fills editable laptop fields without saving, with undo and mobile layout", async ({ page }) => {
    test.setTimeout(90000);
    expect((await page.request.post("/api/admin/products/ai", { data: { mode: "slug", description: "ایسوس" } })).status()).toBe(401);
    await openForm(page);
    expect((await page.request.post("/api/admin/products/ai", { data: { mode: "slug", description: "ایسوس" }, headers: { origin: "https://untrusted.invalid" } })).status()).toBe(403);
    expect((await page.request.post("/api/admin/products/ai", { data: { mode: "wrong", description: "ایسوس" } })).status()).toBe(400);
    expect((await page.request.post("/api/admin/products/ai", { data: { mode: "slug", description: "x".repeat(31000) } })).status()).toBe(400);
    await page.getByLabel("نام محصول", { exact: true }).fill("نام اولیه");
    await page.getByLabel("اسلاگ", { exact: true }).fill("original-slug");
    await page.route("**/api/admin/product-images/upload", (route) => route.fulfill({ status: 201, json: { image: { key: "products/test.png", url: "/images/hero/laptop-2026.png" } } }));
    await page.locator('#product-images input[type="file"]').first().setInputFiles("public/images/hero/laptop-2026.png");
    await page.getByLabel("انتخاب دستی رنگ").fill("#123456");
    await page.getByRole("button", { name: "افزودن رنگ", exact: true }).click();
    const categoryId = await page.locator('#categoryId option').filter({ hasText: /^لپ‌تاپ$/ }).getAttribute("value");
    let saves = 0;
    page.on("request", (request) => { if (request.url().endsWith("/api/admin/products") && request.method() === "POST") saves++; });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route("**/api/admin/products/ai", async (route) => {
      expect(route.request().postDataJSON().mode).toBe("autofill");
      await gate;
      await route.fulfill({ json: { fields: { name: "لپ‌تاپ ایسوس ویووبوک", slug: "asus-vivobook-16gb", categoryId, brand: "ASUS",
        cpu: "Core i5-1335U", gpu: "Iris Xe", ram: "16", storage: "۵۱۲ گیگ SSD", screenSize: "15.6", fixedPrice: "42000000", stock: "3", warranty: "۱۸ ماه سازگار" }, warnings: ["اطلاعات را بررسی کنید."] } });
    });
    await page.getByLabel("توضیح محصول برای هوش مصنوعی").fill("لپ‌تاپ ایسوس ویووبوک با رم ۱۶ گیگ");
    await page.getByRole("button", { name: "تکمیل فرم با هوش مصنوعی", exact: true }).click();
    await expect(page.getByRole("button", { name: "ایجاد محصول", exact: true })).toBeDisabled();
    await expect(page.getByLabel("نام محصول", { exact: true })).toBeDisabled();
    release();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("لپ‌تاپ ایسوس ویووبوک");
    await expect(page.getByLabel("حافظه رم (گیگابایت)")).toHaveValue("16");
    await expect(page.getByLabel("برند", { exact: true })).toHaveValue("ASUS");
    await expect(page.getByLabel("قیمت ثابت (تومان)", { exact: true })).toHaveValue("42000000");
    await expect(page.getByRole("status").filter({ hasText: "اطلاعات پیشنهادی" })).toBeVisible();
    await expect(page.getByRole("button", { name: "حذف رنگ #123456" })).toBeVisible();
    await expect(page.locator('#product-images img')).toHaveCount(1);
    await page.getByLabel("انتخاب دستی رنگ").fill("#abcdef");
    await page.getByRole("button", { name: "افزودن رنگ", exact: true }).click();
    expect(saves).toBe(0);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    await page.screenshot({ path: "/tmp/lamerd-product-ai-mobile.png", fullPage: true });
    await page.getByRole("button", { name: "بازگردانی فرم قبل از تکمیل هوشمند" }).click();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("نام اولیه");
    await expect(page.getByLabel("اسلاگ", { exact: true })).toHaveValue("original-slug");
    await expect(page.getByLabel("حافظه رم (گیگابایت)")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "حذف رنگ #ABCDEF" })).toBeVisible();
    await expect(page.locator('#product-images img')).toHaveCount(1);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "/tmp/lamerd-product-ai-desktop.png", fullPage: true });
  });

  test("discovers sourced photos, imports with retry, prevents duplicates and keeps selected photos on undo", async ({ page }) => {
    test.setTimeout(90000);
    for (const path of ["/api/admin/products/ai/images", "/api/admin/product-images/import"])
      expect((await page.request.post(path, { data: { description: "ASUS X1504", url: "https://www.asus.com/photo.jpg" } })).status()).toBe(401);
    await openForm(page);
    for (const path of ["/api/admin/products/ai/images", "/api/admin/product-images/import"])
      expect((await page.request.post(path, { data: {}, headers: { origin: "https://untrusted.invalid" } })).status()).toBe(403);
    expect((await page.request.post("/api/admin/product-images/import", { data: { url: "https://127.0.0.1/secret" } })).status()).toBe(400);
    await page.getByLabel("نام محصول", { exact: true }).fill("نام اولیه");
    await page.route("**/api/admin/products/ai", (route) => route.fulfill({ json: { fields: { name: "لپ‌تاپ ایسوس X1504", slug: "asus-vivobook-x1504" }, warnings: [] } }));
    const photo = "https://www.asus.com/test-product-photo.jpg";
    await page.route(photo, (route) => route.fulfill({ path: "public/images/hero/laptop-2026.png", contentType: "image/png" }));
    let releaseSearch!: () => void;
    const searchGate = new Promise<void>((resolve) => { releaseSearch = resolve; });
    await page.route("**/api/admin/products/ai/images", async (route) => {
      expect(route.request().postDataJSON().description).toContain("asus-vivobook-x1504");
      await searchGate;
      await route.fulfill({ json: { images: [{ url: photo, sourceUrl: "https://www.asus.com/product/x1504", title: "ASUS X1504" }], warnings: [] } });
    });
    await page.getByLabel("توضیح محصول برای هوش مصنوعی").fill("ایسوس ویووبوک X1504");
    await page.getByRole("button", { name: "تکمیل فرم با هوش مصنوعی", exact: true }).click();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("لپ‌تاپ ایسوس X1504");
    await expect(page.getByLabel("نام محصول", { exact: true })).toBeEnabled();
    await expect(page.getByRole("status").filter({ hasText: "در حال یافتن تصاویر" })).toBeVisible();
    releaseSearch();
    const panel = page.getByRole("region", { name: "تصاویر پیشنهادی محصول" });
    await expect(panel.getByRole("link", { name: /مشاهده منبع تصویر/ })).toHaveAttribute("href", "https://www.asus.com/product/x1504");
    let releaseImport!: () => void;
    const importGate = new Promise<void>((resolve) => { releaseImport = resolve; });
    let attempts = 0;
    await page.route("**/api/admin/product-images/import", async (route) => {
      expect(route.request().postDataJSON()).toEqual({ url: photo });
      if (++attempts === 1) return route.fulfill({ status: 422, json: { error: "دریافت تصویر ممکن نشد." } });
      await importGate;
      return route.fulfill({ status: 201, json: { image: { url: "/images/hero/laptop-2026.png" } } });
    });
    const add = panel.getByRole("button", { name: "افزودن تصویر پیشنهادی ۱" });
    await add.click();
    await expect(panel.getByRole("alert")).toContainText("دریافت تصویر ممکن نشد");
    await add.click();
    await expect(page.getByRole("button", { name: "در حال آپلود تصاویر...", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "بازگردانی فرم قبل از تکمیل هوشمند" })).toBeDisabled();
    releaseImport();
    await expect(add).toHaveText("به تصاویر محصول اضافه شد");
    await expect(add).toBeDisabled();
    await expect(page.locator("#product-images img")).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    await page.screenshot({ path: "/tmp/lamerd-product-ai-images-mobile.png", fullPage: true });
    await page.getByRole("button", { name: "بازگردانی فرم قبل از تکمیل هوشمند" }).click();
    await expect(panel).toHaveCount(0);
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("نام اولیه");
    await expect(page.locator("#product-images img")).toHaveCount(1);
  });

  test("image search failure and empty results leave autofilled fields available", async ({ page }) => {
    await openForm(page);
    await page.route("**/api/admin/products/ai", (route) => route.fulfill({ json: { fields: { name: "لپ‌تاپ ایسوس", slug: "asus-laptop" }, warnings: [] } }));
    let calls = 0;
    await page.route("**/api/admin/products/ai/images", (route) => route.fulfill(++calls === 1
      ? { status: 503, json: { error: "جستجوی تصاویر انجام نشد." } }
      : { json: { images: [], warnings: ["تصویر قابل دریافت پیدا نشد."] } }));
    await page.getByLabel("توضیح محصول برای هوش مصنوعی").fill("لپ‌تاپ ایسوس");
    await page.getByRole("button", { name: "تکمیل فرم با هوش مصنوعی", exact: true }).click();
    const panel = page.getByRole("region", { name: "تصاویر پیشنهادی محصول" });
    await expect(panel.getByRole("alert")).toHaveText("جستجوی تصاویر انجام نشد.");
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("لپ‌تاپ ایسوس");
    await expect(page.getByLabel("نام محصول", { exact: true })).toBeEnabled();
    await panel.getByRole("button", { name: "جستجوی دوباره تصاویر" }).click();
    await expect(panel.getByRole("status")).toHaveText("تصویر قابل دریافت پیدا نشد.");
    await expect(page.getByRole("button", { name: "ایجاد محصول", exact: true })).toBeEnabled();
  });

  test("can fill fields without photo requests and enable image search for a later autofill", async ({ page }) => {
    await openForm(page);
    const toggle = page.getByRole("checkbox", { name: "جستجوی تصاویر همراه با تکمیل فرم" });
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    let autofills = 0;
    let searches = 0;
    await page.route("**/api/admin/products/ai", (route) => route.fulfill({ json: {
      fields: { name: `محصول آزمایشی ${++autofills}`, slug: `test-product-${autofills}` }, warnings: [],
    } }));
    await page.route("**/api/admin/products/ai/images", (route) => {
      searches++;
      return route.fulfill({ json: { images: [], warnings: ["تصویری پیدا نشد."] } });
    });
    await page.getByLabel("توضیح محصول برای هوش مصنوعی").fill("لپ‌تاپ دل Latitude 5440");
    const fill = page.getByRole("button", { name: "تکمیل فرم با هوش مصنوعی", exact: true });
    const panel = page.getByRole("region", { name: "تصاویر پیشنهادی محصول" });
    await fill.click();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("محصول آزمایشی 1");
    await expect(fill).toBeEnabled();
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "اطلاعات پیشنهادی" })).not.toContainText("جستجو");
    expect(searches).toBe(0);
    await toggle.check();
    await fill.click();
    await expect(panel.getByRole("status")).toHaveText("تصویری پیدا نشد.");
    expect(searches).toBe(1);
    await toggle.uncheck();
    await expect(panel).toHaveCount(0);
    await fill.click();
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("محصول آزمایشی 3");
    await expect(fill).toBeEnabled();
    await expect(panel).toHaveCount(0);
    expect(searches).toBe(1);
  });

  test("manual entry can generate only its slug, recover from AI failure and save normally", async ({ page }) => {
    test.setTimeout(90000);
    await openForm(page);
    const slugButton = page.getByRole("button", { name: "ساخت اسلاگ با هوش مصنوعی", exact: true });
    await expect(slugButton).toBeDisabled();
    await page.getByLabel("نام محصول", { exact: true }).fill("لپ‌تاپ دستی آزمایشی");
    await page.getByLabel("اسلاگ", { exact: true }).fill("manual-original");
    await page.getByLabel("دسته‌بندی", { exact: true }).selectOption({ label: "لپ‌تاپ" });
    await page.getByLabel("برند", { exact: true }).selectOption("ASUS");
    await page.getByLabel("قیمت ثابت (تومان)", { exact: true }).fill("25000000");
    await page.getByLabel("گارانتی", { exact: true }).fill("گارانتی آزمایشی");
    await page.getByRole("button", { name: /^افزودن ویژگی/ }).click();
    await page.getByLabel("نام ویژگی ۱", { exact: true }).fill("نوع حافظه");
    await page.getByLabel("مقدار ویژگی ۱", { exact: true }).fill("SSD");
    let fail = true;
    const slug = `ai-manual-${Date.now()}`;
    await page.route("**/api/admin/products/ai", (route) => {
      expect(route.request().postDataJSON().mode).toBe("slug");
      expect(JSON.parse(route.request().postDataJSON().description).name).toBe("لپ‌تاپ دستی آزمایشی");
      return route.fulfill(fail ? { status: 503, json: { error: "ارتباط با هوش مصنوعی برقرار نشد." } } : { json: { fields: { slug }, warnings: [] } });
    });
    await slugButton.click();
    await expect(page.getByRole("alert").filter({ hasText: "ارتباط با هوش مصنوعی برقرار نشد" })).toBeVisible();
    await expect(page.getByLabel("اسلاگ", { exact: true })).toHaveValue("manual-original");
    await expect(page.getByRole("button", { name: "ایجاد محصول", exact: true })).toBeEnabled();
    fail = false;
    await slugButton.click();
    await expect(page.getByLabel("اسلاگ", { exact: true })).toHaveValue(slug);
    await expect(page.getByLabel("نام محصول", { exact: true })).toHaveValue("لپ‌تاپ دستی آزمایشی");
    await expect(page.getByLabel("قیمت ثابت (تومان)", { exact: true })).toHaveValue("25000000");
    await expect(page.getByLabel("مقدار ویژگی ۱", { exact: true })).toHaveValue("SSD");
    const saved = page.waitForResponse((response) => response.url().endsWith("/api/admin/products") && response.request().method() === "POST");
    await page.getByRole("button", { name: "ایجاد محصول", exact: true }).click();
    expect((await saved).status()).toBe(201);
    await expect(page).toHaveURL(/admin\/products$/);
  });
});
