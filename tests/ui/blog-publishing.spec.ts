import { test, expect, type Page } from "@playwright/test";

test.describe("blog publishing clarity and recovery", () => {
  test.skip(!process.env.BLOG_E2E, "Requires isolated blog fixtures");
  test.describe.configure({ mode: "serial" });
  let editUrl: string;
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  }
  test("draft saves stay private; publishing is explicit and validation preserves work", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/new");
    await expect(page.getByLabel("وضعیت نسخه ذخیره‌شده")).toContainText(
      "هنوز ذخیره نشده",
    );
    await page
      .getByLabel("عنوان مقاله", { exact: true })
      .fill("راهنمای انتشار روشن");
    await page.getByLabel("نامک (نشانی مقاله)").fill("publishing-audit");
    await page
      .getByRole("textbox", { name: "متن مقاله", exact: true })
      .fill("متن مقاله برای بررسی انتشار مستقیم و ذخیره امن پیش‌نویس");
    await page.getByLabel("برچسب‌ها (جداشده با ویرگول)").fill("آموزش، لپ‌تاپ");
    // Enter must use the ordinary save button, never the new publish action.
    await page.getByLabel("عنوان مقاله", { exact: true }).press("Enter");
    await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
    editUrl = page.url();
    await expect(page.getByLabel("وضعیت نسخه ذخیره‌شده")).toContainText(
      "پیش‌نویس",
    );
    await page.goto("/admin/blog");
    await expect(page.locator("#admin-main article").first()).toContainText(
      "راهنمای انتشار روشن",
    );
    await page.goto("/admin/blog/settings");
    await page
      .getByRole("combobox", { name: "جایگاه ۱", exact: true })
      .selectOption({ label: "راهنمای انتشار روشن — هنوز منتشر نشده" });
    await expect(
      page.getByText(
        "این مقاله هنوز منتشر نشده است؛ ابتدا آن را از ویرایشگر منتشر کنید.",
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
    await page.goto("/blog");
    await expect(page.locator("main")).not.toContainText("راهنمای انتشار روشن");
    await page.goto(editUrl);
    await page
      .getByRole("button", { name: "انتشار اکنون", exact: true })
      .click();
    const error = page.locator("form").getByRole("alert");
    await expect(error).toContainText("خلاصه مقاله را وارد کنید");
    await expect(error).toBeFocused();
    await expect(page.getByLabel("عنوان مقاله", { exact: true })).toHaveValue(
      "راهنمای انتشار روشن",
    );
    await expect(page.getByLabel("برچسب‌ها (جداشده با ویرگول)")).toHaveValue(
      "آموزش، لپ‌تاپ",
    );
    await page
      .getByLabel("خلاصه مقاله")
      .fill("خلاصه‌ای روشن برای نمایش در فهرست وبلاگ");
    // Immediate publication also works with a previously selected schedule.
    await page
      .getByRole("combobox", { name: "وضعیت", exact: true })
      .selectOption("scheduled");
    await page
      .getByRole("button", { name: "انتشار اکنون", exact: true })
      .click();
    await expect(page.getByLabel("وضعیت نسخه ذخیره‌شده")).toContainText(
      "قابل مشاهده",
    );
    await expect(
      page.getByRole("link", { name: "مشاهده مقاله در سایت" }),
    ).toHaveAttribute("href", "/blog/publishing-audit");
    await page.getByLabel("نامک (نشانی مقاله)").fill("Publishing-Audit");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(page.getByLabel("نامک (نشانی مقاله)")).toHaveValue(
      "publishing-audit",
    );
    await expect(
      page.getByRole("link", { name: "مشاهده مقاله در سایت" }),
    ).toHaveAttribute("href", "/blog/publishing-audit");
    await page.goto("/blog");
    await expect(page.locator(".blog-feature").first()).toContainText(
      "راهنمای انتشار روشن",
    );
    await page.goto("/blog/publishing-audit");
    await expect(
      page.getByRole("heading", { name: "راهنمای انتشار روشن", exact: true }),
    ).toBeVisible();
  });
  test("hidden latest section still offers the archive and old page numbers recover", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/settings");
    await page.getByRole("checkbox", { name: "جدیدترین مقاله‌ها" }).uncheck();
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
    await page.goto("/blog");
    await page.getByRole("link", { name: "همه مقالات", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "همه مقالات", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "راهنمای انتشار روشن", exact: true }),
    ).toBeVisible();
    await page.goto("/blog?page=999");
    await expect(page.locator("main article").first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "مقاله‌ای پیدا نشد" }),
    ).toHaveCount(0);
    await page.goto("/admin/blog/settings");
    await page.getByRole("checkbox", { name: "جدیدترین مقاله‌ها" }).check();
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
  });
  test("stale list actions cannot trash a newer article", async ({ page }) => {
    await login(page);
    await page.goto(
      "/admin/blog?q=" + encodeURIComponent("راهنمای انتشار روشن"),
    );
    const editor = await page.context().newPage();
    await editor.goto(editUrl);
    await editor
      .getByLabel("خلاصه مقاله")
      .fill("ویرایش تازه که نباید از فهرست قدیمی حذف شود");
    await editor
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(editor.locator("form").getByRole("status")).toContainText(
      "مقاله ذخیره شد",
    );
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "زباله‌دان", exact: true }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "مقاله تغییر کرده",
    );
    await page.goto("/blog/publishing-audit");
    await expect(
      page.getByRole("heading", { name: "راهنمای انتشار روشن", exact: true }),
    ).toBeVisible();
    await editor.close();
  });
  test("invalid comments keep the entered text for correction", async ({
    page,
  }) => {
    await page.goto("/blog/publishing-audit");
    await page.getByLabel("نام شما").fill("   ");
    await page.getByLabel("ایمیل (اختیاری)").fill("reader@example.com");
    await page
      .getByLabel("متن دیدگاه")
      .fill("این دیدگاه باید پس از خطای نام در فرم باقی بماند.");
    await page
      .getByRole("button", { name: "ارسال دیدگاه", exact: true })
      .click();
    await expect(page.locator("#comments").getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("متن دیدگاه")).toHaveValue(
      "این دیدگاه باید پس از خطای نام در فرم باقی بماند.",
    );
    await expect(page.getByLabel("ایمیل (اختیاری)")).toHaveValue(
      "reader@example.com",
    );
    await page.getByLabel("نام شما").fill("خواننده");
    await page
      .getByRole("button", { name: "ارسال دیدگاه", exact: true })
      .click();
    await expect(page.locator("#comments").getByRole("status")).toContainText(
      "پس از تأیید",
    );
  });
});
