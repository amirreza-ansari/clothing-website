import { expect, test, type Page, type Cookie } from "@playwright/test";
import { mentorLessons } from "../../src/lib/mentor/lessons";
import { MENTOR_STORAGE_KEY } from "../../src/lib/mentor/progress";

// This suite changes records. It deliberately only accepts the dedicated local server.
test.skip(process.env.PLAYWRIGHT_BASE_URL !== "http://localhost:3165", "Requires the dedicated isolated mentor server");
test.describe.configure({ mode: "serial" });
let cookies: Cookie[] = [];
test.beforeAll(async ({ browser, baseURL }) => {
  if (baseURL !== "http://localhost:3165") throw new Error("Use scripts/mentor-ui-server.mjs and PLAYWRIGHT_BASE_URL=http://localhost:3165");
  const page = await browser.newPage();
  await page.goto(`${baseURL}/admin/login`);
  await page.getByLabel("رمز عبور").fill("local-mentor-test");
  await page.getByRole("button", { name: "ورود به داشبورد" }).click();
  await expect(page).toHaveURL(/admin\/overview/, { timeout: 60000 });
  cookies = await page.context().cookies();
  await page.close();
});
test.beforeEach(async ({ context, page }) => {
  await context.addCookies(cookies);
  await page.emulateMedia({ reducedMotion: "reduce" });
});
const popover = (page: Page) => page.locator(".admin-mentor-popover");
async function step(page: Page, id: string) {
  await expect(popover(page)).toHaveAttribute("data-mentor-step", id);
  await expect(popover(page).getByRole("button", { name: "تلاش دوباره" })).toHaveCount(0);
}
async function start(page: Page, id: string) {
  await page.goto("/admin/learn");
  await page.locator(`[data-mentor-lesson="${id}"]`).getByRole("button", { name: "شروع آموزش", exact: true }).click();
  await step(page, mentorLessons.find((lesson) => lesson.id === id)!.steps[0].id);
}
async function reviewNext(page: Page) {
  const review = popover(page).getByRole("button", { name: "آموزش بدون اعمال تغییر", exact: true });
  if (await review.count()) await review.click();
  else await popover(page).getByRole("button", { name: /^(بعدی|پایان آموزش)$/ }).click();
}
async function choose(page: Page, lessonId: string) {
  const lesson = mentorLessons.find((item) => item.id === lessonId)!;
  let records = page.locator("[data-mentor-record]:visible");
  const formStep = lesson.steps.find((item) => item.record && item.target.startsWith('[data-mentor-form='));
  if (formStep && !["products", "blog"].includes(lesson.section)) records = records.filter({ has: page.locator(formStep.target) });
  const record = records.first();
  if (lesson.section === "products" || lessonId === "blog-edit") {
    await record.locator(`a[href^="/admin/${lesson.section}/"]:not([target="_blank"])`).first().click();
  } else if (await record.evaluate((element) => element.tagName === "DETAILS")) {
    await record.locator("summary").first().click();
  } else {
    await record.getByRole("button", { name: "انتخاب برای آموزش" }).click();
  }
}
for (const lesson of mentorLessons) {
  test(`all targets: ${lesson.id}`, async ({ page }) => {
    test.setTimeout(60000);
    await start(page, lesson.id);
    for (const current of lesson.steps) {
      await step(page, current.id);
      await expect(page.locator(`${current.target}.driver-active-element`)).toBeVisible();
      if (current.kind === "select") await choose(page, lesson.id);
      else await reviewNext(page);
    }
    await expect(popover(page)).toHaveCount(0);
    const status = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).lessons, MENTOR_STORAGE_KEY);
    expect(status[lesson.id].status).toBe("reviewed");
  });
}

test("product creation validates fields, stays on failed save, then records confirmed success", async ({ page }) => {
  await start(page, "products-create");
  await reviewNext(page);
  await step(page, "identity");
  await popover(page).getByRole("button", { name: "بعدی", exact: true }).click();
  await step(page, "identity");
  await expect(popover(page).getByRole("status")).toContainText("فیلدهای لازم");
  const slug = `mentor-product-${Date.now()}`;
  await page.locator("#name").fill("محصول آموزش مدیریت");
  await page.locator("#slug").fill(slug);
  await page.locator("#slug").press("Tab");
  await step(page, "category");
  await page.locator("#categoryId").selectOption({ index: 1 });
  await step(page, "brand");
  await page.locator("#brand").selectOption({ index: 1 });
  await step(page, "specs");
  await page.getByRole("button", { name: /افزودن ویژگی/ }).click();
  await page.getByLabel("نام ویژگی ۱", { exact: true }).fill("نوع اتصال");
  await page.getByLabel("مقدار ویژگی ۱", { exact: true }).fill("بی‌سیم");
  await page.getByLabel("مقدار ویژگی ۱", { exact: true }).press("Tab");
  await step(page, "images");
  await page.route("**/api/admin/product-images", (route) => route.fulfill({ status: 201, json: { image: { key: "products/mentor.webp", url: "/images/hero/laptop-2026.png" } } }));
  // Manual URL adds an existing store image; no live storage service is used.
  await page.locator('[data-mentor="product-images"] input[type="url"]').fill("/images/hero/laptop-2026.png");
  await page.locator('[data-mentor="product-images"]').getByRole("button", { name: "افزودن آدرس تصویر" }).click();
  await step(page, "colors");
  await reviewNext(page);
  await step(page, "pricing");
  await page.locator("#fixedPrice").fill("1250000");
  await page.locator("#fixedPrice").press("Tab");
  await step(page, "stock");
  await page.locator("#stock").fill("3");
  await page.locator("#warranty").fill("گارانتی آزمایشی");
  await page.locator("#warranty").press("Tab");
  await step(page, "review");
  await reviewNext(page);
  await step(page, "save");
  await page.route("**/api/admin/products", (route) => route.fulfill({ status: 422, json: { error: "خطای اعتبارسنجی آزمایشی" } }), { times: 1 });
  await page.locator('[data-mentor="product-save"] button[type="submit"]').click();
  await expect(page.locator('[data-mentor-form="product"]').getByRole("alert")).toContainText("خطای اعتبارسنجی آزمایشی");
  await step(page, "save");
  await page.locator('[data-mentor="product-save"] button[type="submit"]').click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(popover(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).lessons["products-create"].status, MENTOR_STORAGE_KEY)).toBe("practiced");

});

test("pause preserves edits, refresh resumes safely, and exit restores focus", async ({ page }) => {
  await start(page, "products-create");
  await reviewNext(page);
  await page.locator("#name").fill("نام ذخیره‌نشده");
  await popover(page).getByRole("button", { name: "توقف آموزش", exact: true }).click();
  await expect(page.locator("#name")).toHaveValue("نام ذخیره‌نشده");
  await expect(page.locator('[data-mentor="help"]')).toBeFocused();
  await page.getByRole("button", { name: "راهنمای این بخش" }).click();
  await page.locator('[data-mentor-lesson="products-create"]').getByRole("button", { name: "ادامه آموزش", exact: true }).click();
  await step(page, "identity");
  await page.reload();
  await expect(popover(page)).toHaveCount(0);
  await page.getByRole("button", { name: "راهنمای این بخش" }).click();
  await page.locator('[data-mentor-lesson="products-create"]').getByRole("button", { name: "ادامه آموزش", exact: true }).click();
  await step(page, "new");
  await expect(page.locator("#name")).toHaveValue("");
  await expect(page.getByRole("status").filter({ hasText: "بازیابی نمی‌شوند" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".driver-overlay")).toHaveCount(0);
});

test("empty selection offers retry and creation prerequisite without a false highlight", async ({ page }) => {
  await page.goto("/admin/coupons?q=no-such-mentor-coupon");
  await page.getByRole("button", { name: "راهنمای این بخش" }).click();
  await page.locator('[data-mentor-lesson="coupons-edit"]').getByRole("button", { name: "شروع آموزش" }).click();
  await expect(popover(page).getByRole("button", { name: "تلاش دوباره" })).toBeVisible({ timeout: 15000 });
  await expect(page.locator("#admin-main.driver-active-element")).toHaveCount(0);
  await expect(popover(page).getByRole("button", { name: "آموزش پیش‌نیاز" })).toBeVisible();
  await popover(page).getByRole("button", { name: "توقف آموزش" }).click();
});

test("tab preparation, mobile placement, reduced motion and keyboard controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, "content-faqs");
  await expect(page.getByRole("tab", { name: "پرسش‌های متداول" })).toHaveAttribute("aria-selected", "true");
  await expect(popover(page)).toHaveAttribute("dir", "rtl");
  await expect(popover(page)).toHaveAttribute("aria-describedby", "driver-popover-description");
  await page.screenshot({ path: "/tmp/lapiran-mentor-mobile.png" });
  const box = await popover(page).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(391);
  expect(box!.y + box!.height).toBeLessThanOrEqual(845);
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
  await page.keyboard.press("Escape");
  await expect(page.locator(".driver-overlay")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("shared action form completes only after a real note save", async ({ page }) => {
  await start(page, "notes-create");
  await reviewNext(page);
  await step(page, "title");
  await page.locator('[data-mentor="create"] [name="title"]').fill(`یادداشت آموزش ${Date.now()}`);
  await page.locator('[data-mentor="create"] [name="title"]').press("Tab");
  await step(page, "options");
  await popover(page).getByRole("button", { name: "بعدی", exact: true }).click();
  await step(page, "save");
  await page.locator('[data-mentor="create"] button[type="submit"]').click();
  await expect(popover(page)).toHaveCount(0);
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).lessons["notes-create"].status, MENTOR_STORAGE_KEY)).toBe("practiced");
});

test("selected record stays scoped and reload asks for selection again", async ({ page }) => {
  await start(page, "categories-edit");
  const selected = page.locator('[data-mentor-record]:visible').nth(1);
  const key = await selected.getAttribute("data-mentor-record");
  await selected.locator("summary").click();
  await step(page, "edit");
  expect(await page.locator(".driver-active-element").evaluate((element) => element.closest<HTMLElement>("[data-mentor-record]")?.dataset.mentorRecord)).toBe(key);
  await page.reload();
  await page.getByRole("button", { name: "ادامه راهنما", exact: true }).click();
  await step(page, "select");
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), MENTOR_STORAGE_KEY)).not.toContain(key!);
});

test("mentor navigation asks before discarding unsaved edits", async ({ page }) => {
  await start(page, "products-create");
  await reviewNext(page);
  await page.locator("#name").fill("پیش‌نویس مهم");
  await page.locator("#slug").fill("unsaved-mentor-product");
  await page.locator("#slug").press("Tab");
  await step(page, "category");
  page.once("dialog", (dialog) => dialog.dismiss());
  await popover(page).getByRole("button", { name: "آموزش پیش‌نیاز" }).click();
  await expect(page).toHaveURL(/\/admin\/products\/new$/);
  await expect(page.locator("#name")).toHaveValue("پیش‌نویس مهم");
  await step(page, "category");
  page.once("dialog", (dialog) => dialog.accept());
  await popover(page).getByRole("button", { name: "آموزش پیش‌نیاز" }).click();
  await expect(page).toHaveURL(/\/admin\/categories$/);
  await step(page, "open");
});

test("unavailable localStorage uses memory without breaking lessons", async ({ page }) => {
  await page.addInitScript((key) => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function (name) { if (name === key) throw new Error("Storage disabled"); return get.call(this, name); };
    Storage.prototype.setItem = function (name, value) { if (name === key) throw new Error("Storage disabled"); set.call(this, name, value); };
  }, MENTOR_STORAGE_KEY);
  await start(page, "overview-intro");
  await reviewNext(page);
  await reviewNext(page);
  await page.getByRole("button", { name: "راهنمای این بخش" }).click();
  await expect(page.locator('[data-mentor-lesson="overview-intro"]')).toContainText("مرور شده");
});

test("dialog owns focus while open and guide returns afterward", async ({ page }) => {
  await start(page, "overview-intro");
  await page.evaluate(() => {
    const dialog = document.createElement("dialog");
    dialog.id = "mentor-dialog-fixture";
    const close = document.createElement("button");
    close.textContent = "بستن پنجره آزمایش";
    close.onclick = () => dialog.remove();
    dialog.append(close);
    document.body.append(dialog);
    dialog.showModal();
  });
  await expect(popover(page)).toHaveCount(0);
  await page.getByRole("button", { name: "بستن پنجره آزمایش" }).click();
  await step(page, "intro-0");
});

for (const mode of ["ai", "import"] as const) {
  test(`AI request is customer-controlled and confirmed: ${mode}`, async ({ page }) => {
    let requests = 0;
    await page.route(`**/api/admin/products/ai${mode === "import" ? "/import" : ""}`, (route) => {
      requests++;
      return route.fulfill(requests === 1 ? { status: 502, json: { error: "خطای سرویس آزمایشی" } } : {
        status: 200, json: { fields: { name: "پیشنهاد آزمایشی" }, warnings: [], ...(mode === "import" ? { images: [], sourceUrl: "https://example.com/product" } : {}) },
      });
    });
    await start(page, `products-${mode}`);
    await choose(page, `products-${mode}`);
    await step(page, mode);
    expect(requests).toBe(0);
    if (mode === "ai") {
      await page.locator("#ai-search-images").uncheck();
      await page.locator("#ai-product-description").fill("محصول آزمایشی برای آموزش مدیریت فروشگاه");
    } else await page.locator("#ai-product-url").fill("https://example.com/product");
    const run = page.getByRole("button", { name: mode === "ai" ? "تکمیل فرم با هوش مصنوعی" : "دریافت مشخصات و تصاویر از لینک", exact: true });
    await run.click();
    await expect(page.locator('[data-mentor-form="product"]').getByRole("alert").filter({ hasText: "خطای سرویس آزمایشی" })).toBeVisible();
    await step(page, mode);
    await run.click();
    await step(page, "ai-review");
    expect(requests).toBe(2);
    await popover(page).getByRole("button", { name: "توقف آموزش", exact: true }).click();
    await expect(page.locator("#name")).toHaveValue("پیشنهاد آزمایشی");
  });
}

test("expired authentication pauses without marking the action complete", async ({ page }) => {
  await start(page, "pricing-refresh");
  await reviewNext(page);
  await step(page, "save");
  await page.route("**/api/admin/pricing", (route) => route.request().method() === "POST"
    ? route.fulfill({ status: 401, json: { error: "برای ادامه وارد حساب مدیریت شوید." } }) : route.continue());
  await page.locator('[data-mentor="pricing-refresh"]').click();
  await expect(popover(page)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "نشست مدیریت پایان یافته" })).toBeVisible();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).lessons["pricing-refresh"].status, MENTOR_STORAGE_KEY)).toBe("paused");
});

test("unrelated client navigation pauses the active lesson", async ({ page }) => {
  await start(page, "overview-intro");
  await page.evaluate(() => window.history.pushState({}, "", "/admin/notes"));
  await expect(popover(page)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "مسیر صفحه تغییر کرده" })).toBeVisible();
});


test("desktop dark theme keeps instructions and controls separate", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin/learn");
  await page.getByRole("button", { name: "تغییر به حالت تاریک", exact: true }).click();
  await start(page, "categories-create");
  await expect(page.locator("html")).toHaveClass(/dark/);
  const guide = await popover(page).boundingBox();
  const work = await page.locator(".admin-workspace").boundingBox();
  expect(guide!.x + guide!.width).toBeLessThan(work!.x);
  await page.screenshot({ path: "/tmp/lapiran-mentor-desktop.png" });
});
