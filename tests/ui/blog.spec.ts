import { expect, test, type Page } from "@playwright/test";
const password = process.env.ADMIN_E2E_PASSWORD;
// Only run against scripts/blog-ui-seed.ts fixtures in an isolated local _test database.
test.describe("Persian blog", () => {
  test.skip(
    !process.env.BLOG_E2E,
    "Set BLOG_E2E for the isolated blog fixture server",
  );
  test.describe.configure({ mode: "serial" });
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(password!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  }
  test("public layouts, filtering, article body, mobile and themes", async ({
    page,
  }) => {
    await page.goto("/blog");
    await expect(page.getByRole("heading", { name: "وبلاگ." })).toBeVisible();
    await expect(page.locator(".blog-feature")).toHaveCount(6);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => {
      localStorage.setItem("lamerd-theme", "light");
      document.documentElement.classList.remove("dark");
    });
    await page.screenshot({
      path: "/tmp/lamerd-blog-desktop.png",
      fullPage: true,
    });
    await page.goto("/blog/blog-ui-0");
    await expect(
      page.getByRole("heading", {
        name: "راهنمای انتخاب لپ‌تاپ برای طراحان",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator(".blog-prose table")).toBeVisible();
    await expect(page.locator(".blog-prose figcaption")).toContainText(
      "شناخت نیازها",
    );
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(1);
    await page.screenshot({
      path: "/tmp/lamerd-blog-article.png",
      fullPage: true,
    });
    for (const path of ["/blog", "/blog/blog-ui-0"]) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBeTruthy();
    }
    await page.screenshot({
      path: "/tmp/lamerd-blog-mobile.png",
      fullPage: true,
    });
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
      localStorage.setItem("lamerd-theme", "dark");
    });
    await page.screenshot({
      path: "/tmp/lamerd-blog-dark.png",
      fullPage: true,
    });
    await page.goto("/blog?q=كيبورد");
    await expect(page.locator(".blog-feature")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "نتایج جستجو" }),
    ).toBeVisible();
    await page.goto("/blog?q=no-matching-article");
    await expect(
      page.getByRole("heading", { name: "مقاله‌ای پیدا نشد" }),
    ).toBeVisible();
  });
  test("protects administration and preview routes", async ({ page }) => {
    for (const path of [
      "/admin/blog",
      "/admin/blog/new",
      "/admin/blog/preview/000000000000000000000001",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/admin\/login/);
    }
    expect((await page.request.post("/api/admin/media")).status()).toBe(401);
  });
  test("visual editing, upload, draft preview, publish, and slug redirect", async ({
    page,
    browser,
    baseURL,
  }) => {
    await login(page);
    await page.goto("/admin/blog/new");
    await page
      .getByLabel("عنوان مقاله", { exact: true })
      .fill("مقاله آزمایش انتشار");
    await page.getByLabel("نامک (نشانی مقاله)").fill("blog-e2e-publish");
    await page
      .getByLabel("خلاصه مقاله")
      .fill("راهنمای آزمایشی برای بررسی کامل انتشار مقاله");
    await page
      .getByRole("textbox", { name: "متن مقاله", exact: true })
      .fill(
        "این متن توسط ویرایشگر بصری نوشته شده است و باید در مقاله منتشر شود.",
      );
    await page.route("**/api/admin/media", (route) =>
      route.fulfill({
        status: 201,
        json: { image: { url: "/images/hero/laptop-2026.png" } },
      }),
    );
    await page.getByLabel("انتخاب تصویر", { exact: true }).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQTkAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await page.getByLabel("متن جایگزین تصویر").fill("تصویر مقاله آزمایش");
    const mutationRequest = page.waitForRequest(
      (request) =>
        request.method() === "POST" &&
        Boolean(request.headers()["next-action"]),
    );
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
    const preview = page.getByRole("link", {
      name: "پیش‌نمایش نسخه ذخیره‌شده",
    });
    const previewUrl = await preview.getAttribute("href");
    const guest = await browser.newContext({
      baseURL,
      userAgent: "Mozilla/5.0",
    });
    const mutation = await mutationRequest;
    const unauthorized = await guest.request.post(mutation.url(), {
      headers: {
        "next-action": mutation.headers()["next-action"],
        "content-type": mutation.headers()["content-type"],
        origin: baseURL!,
      },
      data: mutation.postDataBuffer()!,
    });
    expect(await unauthorized.text()).toContain(
      "برای ادامه وارد حساب مدیریت شوید.",
    );
    const draftResponse = await guest.request.get("/blog/blog-e2e-publish");
    const draftHtml = await draftResponse.text();
    expect(draftHtml).toContain('content="noindex"');
    expect(draftHtml).toContain("مقاله موردنظر پیدا نشد");
    expect(draftHtml).not.toContain("مقاله آزمایش انتشار");
    expect((await page.request.get(previewUrl!)).status()).toBe(200);
    await page
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("published");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    expect((await guest.request.get("/blog/blog-e2e-publish")).status()).toBe(
      200,
    );
    await page.getByLabel("نامک (نشانی مقاله)").fill("blog-e2e-renamed");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    const reader = await guest.newPage();
    await reader.goto("/blog/blog-e2e-publish");
    await expect(reader).toHaveURL(/blog-e2e-renamed$/);
    await expect(
      reader.getByRole("heading", { name: "مقاله آزمایش انتشار", exact: true }),
    ).toBeVisible();
    await guest.close();
  });
  test("scheduling excludes future posts from pages and sitemap, then unpublishes", async ({
    page,
    browser,
    baseURL,
  }) => {
    await login(page);
    await page.goto("/admin/blog?q=مقاله آزمایش انتشار");
    await page.getByRole("link", { name: "ویرایش", exact: true }).click();
    await page
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("scheduled");
    const future = new Date(Date.now() + 86400000 + 210 * 60000)
      .toISOString()
      .slice(0, 16);
    await page.getByLabel("زمان انتشار (تهران)").fill(future);
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    const guest = await browser.newContext({
      baseURL,
      userAgent: "Mozilla/5.0",
    });
    const hidden = await (
      await guest.request.get("/blog/blog-e2e-renamed")
    ).text();
    expect(hidden).toContain('content="noindex"');
    expect(hidden).not.toContain("مقاله آزمایش انتشار");
    expect(
      await (await guest.request.get("/sitemap.xml")).text(),
    ).not.toContain("blog-e2e-renamed");
    await page
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("draft");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    await guest.close();
  });
  test("guest comments remain private until moderation and show admin replies", async ({
    page,
    browser,
    baseURL,
  }) => {
    await page.goto("/blog/blog-ui-0");
    await page.getByLabel("نام شما").fill("خواننده آزمایش");
    await page.getByLabel("ایمیل (اختیاری)").fill("private-blog@example.com");
    await page
      .getByLabel("متن دیدگاه")
      .fill("دیدگاه آزمایشی برای بررسی روند تأیید");
    await page
      .getByRole("button", { name: "ارسال دیدگاه", exact: true })
      .click();
    await expect(page.locator("#comments").getByRole("status")).toContainText(
      "پس از تأیید",
    );
    await page.reload();
    await expect(page.locator("#comments article")).toHaveCount(0);
    await login(page);
    await page.goto("/admin/blog/comments");
    const comment = page
      .locator("#admin-main article")
      .filter({ hasText: "خواننده آزمایش" });
    await comment
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("approved");
    await comment.getByLabel("پاسخ مدیر").fill("سپاس از همراهی شما");
    await comment.getByRole("button", { name: "ذخیره تغییرات" }).click();
    const guest = await browser.newContext({
      baseURL,
      userAgent: "Mozilla/5.0",
    });
    const reader = await guest.newPage();
    await reader.goto("/blog/blog-ui-0");
    await expect(reader.locator("#comments")).toContainText(
      "سپاس از همراهی شما",
    );
    expect(await reader.content()).not.toContain("private-blog@example.com");
    await guest.close();
  });
  test("admin settings, featured order, categories, and mobile editor", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/settings");
    await page.getByLabel("عنوان جدیدترین‌ها").fill("تازه‌های فناوری");
    await page
      .getByRole("combobox", { name: "جایگاه ۱", exact: true })
      .selectOption({ label: "راهنمای انتخاب لپ‌تاپ برای طراحان" });
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
    await page.goto("/blog");
    await expect(
      page.getByRole("heading", { name: "تازه‌های فناوری" }),
    ).toBeVisible();
    await expect(page.locator(".blog-feature").first()).toContainText(
      "راهنمای انتخاب لپ‌تاپ برای طراحان",
    );
    await page.goto("/admin/blog/categories");
    const create = page.locator("section").first();
    await create.getByLabel("نام دسته", { exact: true }).fill("بررسی تخصصی");
    await create.getByLabel("نامک", { exact: true }).fill("reviews");
    await create.getByRole("button", { name: "افزودن دسته" }).click();
    await expect(page.locator('input[value="reviews"]')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/blog/new");
    await expect(
      page.getByRole("textbox", { name: "متن مقاله", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: "/tmp/lamerd-blog-editor-mobile.png",
      fullPage: true,
    });
  });
  test("stale edits cannot overwrite a newer saved article", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog?q=مقاله آزمایش انتشار");
    await page.getByRole("link", { name: "ویرایش", exact: true }).click();
    await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
    const second = await page.context().newPage();
    await second.goto(page.url());
    await second.getByLabel("خلاصه مقاله").fill("ویرایش قدیمی در پنجره دوم");
    await page.getByLabel("خلاصه مقاله").fill("ویرایش جدید محفوظ می‌ماند");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(
      page.getByText("نسخه ذخیره‌شده", { exact: true }),
    ).toBeVisible();
    await second
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(second.locator("form").getByRole("alert")).toContainText(
      "پنجره دیگری",
    );
    await page.reload();
    await expect(page.getByLabel("خلاصه مقاله")).toHaveValue(
      "ویرایش جدید محفوظ می‌ماند",
    );
    await second.close();
  });
});
