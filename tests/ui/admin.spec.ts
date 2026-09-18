import { expect, test, type Page } from "@playwright/test";

// Run against an isolated seeded database/server; these tests publish content.
// See docs/admin-dashboard.md for the local test setup.
const password = process.env.ADMIN_E2E_PASSWORD;
test.describe("admin management", () => {
  test.skip(
    !password,
    "ADMIN_E2E_PASSWORD must be set for the isolated admin server",
  );
  test.describe.configure({ mode: "serial" });
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(password!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  }
  test("protects routes and media uploads", async ({ page }) => {
    await page.goto("/admin/categories");
    await expect(page).toHaveURL(/admin\/login/);
    expect((await page.request.post("/api/admin/media")).status()).toBe(401);
  });
  test("mobile navigation works without page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.screenshot({
      path: "/tmp/lamerd-admin-mobile.png",
      fullPage: true,
    });
    await page.getByRole("button", { name: "باز کردن منوی مدیریت" }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await drawer
      .getByRole("link", { name: "دسته‌بندی‌ها", exact: true })
      .click();
    await expect(page).toHaveURL(/admin\/categories/);
    await expect(drawer).not.toBeVisible();
    for (const path of [
      "products",
      "users",
      "orders",
      "reviews",
      "content",
      "settings",
    ]) {
      await page.goto(`/admin/${path}`);
      await expect(page.locator("#admin-main h1")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBeTruthy();
    }
    await page.goto("/admin/overview");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({
      path: "/tmp/lamerd-admin-desktop.png",
      fullPage: true,
    });
  });
  test("creates an image category, shows it on the homepage, edits and deletes it", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/categories");
    const create = page.locator("details").filter({
      has: page.locator("summary", { hasText: "افزودن دسته‌بندی جدید" }),
    });
    await create.locator("summary").click();
    await create
      .getByLabel("نام دسته‌بندی", { exact: true })
      .fill("دسته آزمایش تصویر");
    await create
      .getByLabel("نامک (نشانی صفحه)")
      .fill("admin-ui-image-category");
    await page.route("**/api/admin/media", (route) =>
      route.fulfill({
        status: 201,
        json: {
          image: {
            key: "content/test.png",
            url: "/images/hero/laptop-2026.png",
            optimization: {
              originalBytes: 1536 * 1024,
              optimizedBytes: 280 * 1024,
              savingsPercent: 82,
              width: 1600,
              height: 1000,
              format: "webp",
              targetBytes: 300 * 1024,
              targetMet: true,
            },
          },
        },
      }),
    );
    await create.getByLabel("انتخاب تصویر", { exact: true }).setInputFiles({
      name: "category.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l1sAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(create.getByAltText("پیش‌نمایش تصویر")).toBeVisible();
    await expect(create.getByRole("status")).toContainText("حجم ذخیره‌شده: ۲۸۰ کیلوبایت");
    await create
      .getByRole("button", { name: "ایجاد دسته‌بندی", exact: true })
      .click();
    await expect(
      page.locator("summary").filter({ hasText: "دسته آزمایش تصویر" }),
    ).toBeVisible();
    await page.goto("/");
    const rail = page.getByLabel("فهرست افقی دسته‌بندی‌ها");
    const category = rail.getByRole("link", { name: "دسته آزمایش تصویر" });
    await expect(category).toHaveAttribute(
      "href",
      "/category/admin-ui-image-category",
    );
    await expect(category.locator("img")).toHaveAttribute(
      "src",
      "/images/hero/laptop-2026.png",
    );
    expect(
      await rail.evaluate((el) => el.scrollWidth > el.clientWidth),
    ).toBeTruthy();
    await category.click();
    await expect(page).toHaveURL(/category\/admin-ui-image-category/);
    await page.goto("/admin/categories");
    const edit = page.locator("details").filter({
      has: page.locator("summary", { hasText: "دسته آزمایش تصویر" }),
    });
    await edit.locator("summary").click();
    await edit
      .getByLabel("نام دسته‌بندی", { exact: true })
      .fill("دسته ویرایش‌شده");
    await edit.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(
      page.locator("summary").filter({ hasText: "دسته ویرایش‌شده" }),
    ).toBeVisible();
    await page.reload();
    const updated = page
      .locator("details")
      .filter({ has: page.locator("summary", { hasText: "دسته ویرایش‌شده" }) });
    await updated.locator("summary").click();
    page.once("dialog", (dialog) => dialog.accept());
    await updated.getByRole("button", { name: "حذف دسته‌بندی" }).click();
    await expect(updated).toHaveCount(0);
  });
  test("saves image target size and shows the default for older settings", async ({ page }) => {
    await login(page);
    await page.goto("/admin/settings");
    const target = page.getByLabel("حجم هدف (کیلوبایت)");
    await expect(target).toHaveValue("300");
    await target.fill("150");
    await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("تغییرات ذخیره");
    await page.reload();
    await expect(target).toHaveValue("150");
    await target.fill("300");
    await page.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("تغییرات ذخیره");
  });
  test("publishes settings and banner content, retains drafts across editor tabs", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/settings");
    const announcement = page.getByLabel(
      "نوار اعلان بالای سایت (خالی برای مخفی کردن)",
    );
    const original = await announcement.inputValue();
    await announcement.fill("پیام آزمایشی مدیریت فروشگاه");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toContainText("تغییرات ذخیره");
    await page.goto("/");
    await expect(
      page.getByText("پیام آزمایشی مدیریت فروشگاه", { exact: true }),
    ).toBeVisible();
    await page.goto("/admin/settings");
    await page
      .getByLabel("نوار اعلان بالای سایت (خالی برای مخفی کردن)")
      .fill(original);
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.goto("/admin/content");
    await page.getByRole("tab", { name: "اسلایدر اصلی" }).click();
    const panel = page.getByRole("tabpanel");
    const title = panel.getByLabel("عنوان", { exact: true }).first();
    const oldTitle = await title.inputValue();
    await title.fill("عنوان آزمایشی ویترین");
    await page.getByRole("tab", { name: "برندها", exact: true }).click();
    await page.getByRole("tab", { name: "اسلایدر اصلی" }).click();
    await expect(title).toHaveValue("عنوان آزمایشی ویترین");
    await panel.getByRole("button", { name: "ذخیره و انتشار تغییرات" }).click();
    await expect(panel.getByRole("status")).toContainText("ذخیره");
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "عنوان آزمایشی ویترین" }),
    ).toBeVisible();
    await page.goto("/admin/content");
    await page.getByRole("tab", { name: "اسلایدر اصلی" }).click();
    await page
      .getByRole("tabpanel")
      .getByLabel("عنوان", { exact: true })
      .first()
      .fill(oldTitle);
    await page
      .getByRole("tabpanel")
      .getByRole("button", { name: "ذخیره و انتشار تغییرات" })
      .click();
    await expect(page.getByRole("tabpanel").getByRole("status")).toBeVisible();
  });
  test("saves customer access controls and moderates a product review", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/users?q=09120000001");
    const customer = page.locator("details").first();
    await customer.locator("summary").click();
    await customer.getByLabel("مسدود کردن حساب").check();
    await customer.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(customer.locator("summary")).toContainText("مسدود");
    await customer.locator("summary").click();
    await customer.getByLabel("مسدود کردن حساب").uncheck();
    await customer.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(customer.locator("summary")).toContainText("فعال");
    await page.goto("/admin/reviews?status=pending");
    const review = page
      .locator("article")
      .filter({ hasText: "بسته‌بندی مناسب و کیفیت عالی بود." });
    await review.getByRole("button", { name: "تأیید و نمایش" }).click();
    await expect(review).toHaveCount(0);
    await page.goto("/product/test-product-0");
    await expect(
      page.getByText("بسته‌بندی مناسب و کیفیت عالی بود.", { exact: true }),
    ).toBeVisible();
    await page.goto("/admin/reviews?status=approved");
    await page
      .locator("article")
      .filter({ hasText: "بسته‌بندی مناسب و کیفیت عالی بود." })
      .getByRole("button", { name: "لغو تأیید" })
      .click();
    await expect(page.locator("article")).toHaveCount(0);
  });
  test("updates paid order fulfillment and persists its tracking code", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/orders?status=processing");
    const paidOrders = page.locator("details").filter({
      has: page.locator("summary").filter({ hasText: "پرداخت‌شده" }),
    });
    const count = await paidOrders.count();
    const tracking = `ADMIN-UI-${Date.now()}`;
    const paid = paidOrders.first();
    await paid.locator("summary").click();
    await paid.getByLabel("وضعیت ارسال").selectOption("shipped");
    await paid.getByLabel("کد رهگیری").fill(tracking);
    await paid.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(paidOrders).toHaveCount(count - 1);
    await page.goto(`/admin/orders?q=${tracking}`);
    await expect(page.locator("summary")).toContainText("ارسال شده");
    await page.locator("summary").click();
    await expect(page.getByLabel("کد رهگیری")).toHaveValue(tracking);
    await page.getByLabel("وضعیت ارسال").selectOption("delivered");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.locator("summary")).toContainText("تحویل شده");
  });
  test("blocking invalidates an existing customer session and prevents a new login", async ({
    page,
    browser,
    baseURL,
  }) => {
    const customerContext = await browser.newContext({ baseURL });
    const customer = await customerContext.newPage();
    const mobile = `09${Date.now().toString().slice(-9)}`;
    try {
      await customer.goto("/signup");
      await customer.getByLabel("نام کاربری").fill("آزمایش دسترسی مشتری");
      await customer.getByLabel("شماره موبایل").fill(mobile);
      await customer
        .getByLabel("رمز عبور", { exact: true })
        .fill("customer-session-test");
      await customer.getByRole("button", { name: "ساخت حساب کاربری" }).click();
      await expect(customer).toHaveURL("/");
      await customer.goto("/favorites");
      await expect(customer).toHaveURL(/favorites/);
      await login(page);
      await page.goto(`/admin/users?q=${mobile}`);
      const account = page.locator("details").first();
      await account.locator("summary").click();
      await account.getByLabel("مسدود کردن حساب").check();
      await account.getByRole("button", { name: "ذخیره تغییرات" }).click();
      await expect(account.locator("summary")).toContainText("مسدود");
      await customer.goto("/favorites");
      await expect(customer).toHaveURL(/login/);
      await customer.getByLabel("شماره موبایل").fill(mobile);
      await customer
        .getByLabel("رمز عبور", { exact: true })
        .fill("customer-session-test");
      await customer.getByRole("button", { name: "ورود به حساب" }).click();
      await expect(customer.locator("form").getByRole("alert")).toContainText(
        "شماره موبایل یا رمز عبور نادرست است.",
      );
      await account.locator("summary").click();
      await account.getByLabel("مسدود کردن حساب").uncheck();
      await account.getByRole("button", { name: "ذخیره تغییرات" }).click();
      await expect(account.locator("summary")).toContainText("فعال");
    } finally {
      await customerContext.close();
    }
  });
});
