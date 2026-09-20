import { expect, test } from "@playwright/test";
import sharp from "sharp";

// Run against a disposable database seeded with scripts/admin-ui-seed.ts.
test.describe("admin image upload feedback and pending operations", () => {
  test.skip(process.env.IMAGE_UPLOAD_UI_TEST !== "1" || !process.env.ADMIN_E2E_PASSWORD,
    "Requires IMAGE_UPLOAD_UI_TEST=1 and an isolated seeded admin server");

  test.beforeEach(async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  });

  test("keeps batch failures visible and blocks saving/reordering during replacement and deletion", async ({ page }) => {
    await page.route("**/api/admin/pricing", (route) => route.fulfill({ json: { rates: { USD: null, AED: null } } }));
    await page.route("**/api/admin/blog/generations**", (route) => route.fulfill({ json: { available: false, generation: null } }));
    await page.goto("/admin/products/new");
    const manager = page.locator("#product-images");
    const save = page.locator('form button[type="submit"]');
    const jpeg = await sharp({ create: { width: 40, height: 20, channels: 3, background: "red" } }).jpeg().toBuffer();
    let uploads = 0;
    await page.route("**/api/admin/product-images/upload", async (route) => {
      uploads++;
      await route.fulfill({ status: 201, json: { image: { url: `/images/upload-${uploads}.jpg` } } });
    });
    await page.route("**/images/upload-*.jpg", (route) => route.fulfill({ contentType: "image/jpeg", body: jpeg }));
    await manager.locator('input[type="file"]').first().setInputFiles([
      { name: "empty.jpeg", mimeType: "image/jpeg", buffer: Buffer.alloc(0) },
      { name: "valid.jpeg", mimeType: "image/jpeg", buffer: jpeg },
      { name: "second.jpeg", mimeType: "image/jpeg", buffer: jpeg },
    ]);
    await expect(manager.getByRole("alert")).toContainText("empty.jpeg");
    await expect(manager.getByRole("alert")).toContainText("۲ تصویر بارگذاری شد");
    await expect(manager.locator("figure")).toHaveCount(2);
    expect(uploads).toBe(2);
    await expect(save).toBeEnabled();
    // Errors must remain readable past the success-message timeout.
    await page.clock.install();
    await page.clock.fastForward(5000);
    await expect(manager.getByRole("alert")).toBeVisible();

    let releaseReplacement!: () => void;
    const replacement = new Promise<void>((resolve) => { releaseReplacement = resolve; });
    await page.route("**/api/admin/product-images/replace", async (route) => {
      await replacement;
      await route.fulfill({ status: 201, json: { image: { url: "/images/upload-replaced.jpg" } } });
    });
    page.once("filechooser", (chooser) => chooser.setFiles({ name: "replacement.jpeg", mimeType: "image/jpeg", buffer: jpeg }));
    await manager.getByRole("button", { name: "جایگزینی تصویر", exact: true }).first().click({ force: true });
    await expect(save).toBeDisabled();
    await expect(manager.getByRole("button", { name: "حذف تصویر", exact: true }).last()).toBeDisabled();
    await expect(manager.getByRole("button", { name: "انتخاب به عنوان تصویر اصلی" })).toBeDisabled();
    releaseReplacement();
    await expect(manager.locator("figure img").first()).toHaveAttribute("src", "/images/upload-replaced.jpg");
    await expect(save).toBeEnabled();

    let releaseDeletion!: () => void;
    const deletion = new Promise<void>((resolve) => { releaseDeletion = resolve; });
    await page.route("**/api/admin/product-images/delete", async (route) => {
      await deletion;
      await route.fulfill({ json: { deleted: true } });
    });
    page.once("dialog", (dialog) => dialog.accept());
    await manager.getByRole("button", { name: "حذف تصویر", exact: true }).first().click({ force: true });
    await expect(save).toBeDisabled();
    await expect(manager.getByRole("button", { name: "جایگزینی تصویر", exact: true }).last()).toBeDisabled();
    releaseDeletion();
    await expect(manager.locator("figure")).toHaveCount(1);
    await expect(save).toBeEnabled();
  });

  test("media accepts JPEG aliases, reports non-JSON failures, and allows retrying the same file", async ({ page }) => {
    await page.goto("/admin/categories");
    await page.locator("summary").filter({ hasText: "افزودن دسته‌بندی جدید" }).click();
    const input = page.getByLabel("انتخاب تصویر").first();
    const jpeg = await sharp({ create: { width: 40, height: 20, channels: 3, background: "blue" } }).jpeg().toBuffer();
    const file = { name: "photo.jfif", mimeType: "image/pjpeg", buffer: jpeg };
    let attempts = 0;
    await page.route("**/api/admin/media", async (route) => {
      attempts++;
      if (attempts === 1) {
        await route.fulfill({ status: 502, contentType: "text/html", body: "Bad gateway" });
      } else {
        await route.fulfill({ status: 201, json: { image: { url: "/images/retried.jpg" } } });
      }
    });
    await input.setInputFiles(file);
    await expect(page.getByRole("alert").filter({ hasText: "بارگذاری تصویر ناموفق بود" })).toBeVisible();
    await input.setInputFiles(file);
    await expect(page.getByAltText("پیش‌نمایش تصویر").first()).toHaveAttribute("src", "/images/retried.jpg");
    expect(attempts).toBe(2);
  });
});
