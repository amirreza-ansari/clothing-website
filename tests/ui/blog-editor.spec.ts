import { expect, test, type Page } from "@playwright/test";

test.describe("blog editor regressions", () => {
  test.skip(!process.env.BLOG_E2E, "Use the isolated blog fixture server");
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
  }
  async function openExisting(page: Page) {
    await login(page);
    await page.goto(
      "/admin/blog?q=" +
        encodeURIComponent("راهنمای انتخاب لپ‌تاپ برای طراحان"),
    );
    await page.getByRole("link", { name: "ویرایش", exact: true }).click();
    await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
    await expect(page.locator(".tiptap table")).toBeVisible();
  }
  test("opening a saved article stays clean and toolbar follows selections", async ({
    page,
  }) => {
    await openExisting(page);
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
    await page.locator(".tiptap td").first().click();
    await expect(
      page.getByRole("button", { name: "افزودن سطر", exact: true }),
    ).toBeVisible();
    await page.locator(".tiptap h2").first().click();
    await expect(
      page.getByRole("button", { name: "عنوان ۲", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.locator(".tiptap > p").first().click();
    await expect(
      page.getByRole("button", { name: "عنوان ۲", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    await expect(
      page.getByRole("button", { name: "افزودن سطر", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
  });
  test("links insert at the caret, validate locally, and preserve selected text", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/new");
    const editor = page.getByRole("textbox", {
      name: "متن مقاله",
      exact: true,
    });
    await editor.fill("متن مقاله ");
    await editor.press("Control+End");
    await page
      .getByRole("button", { name: "پیوند / محصول", exact: true })
      .click();
    const panel = page.getByRole("group", { name: "تنظیمات پیوند" });
    await panel
      .getByLabel("نشانی پیوند یا صفحه محصول")
      .fill("javascript:alert(1)");
    await panel.getByRole("button", { name: "درج", exact: true }).click();
    await expect(panel.getByRole("alert")).toContainText("https");
    await expect(
      page.getByRole("button", { name: "ذخیره مقاله", exact: true }),
    ).toBeDisabled();
    await panel.getByLabel("نشانی پیوند یا صفحه محصول").fill("/products");
    await panel.getByLabel("متن پیوند (اختیاری)").fill("محصولات");
    await panel.getByLabel("متن پیوند (اختیاری)").press("Enter");
    await expect(editor.locator("a")).toHaveText("محصولات");
    await expect(editor.locator("a")).toHaveAttribute("href", "/products");
    await expect(panel).toHaveCount(0);
    await editor.press("Control+a");
    await expect
      .poll(() => page.evaluate(() => window.getSelection()?.toString()))
      .toBe("متن مقاله محصولات");
    await page
      .getByRole("button", { name: "پیوند / محصول", exact: true })
      .click();
    await panel.getByLabel("نشانی پیوند یا صفحه محصول").fill("/support");
    await panel.getByRole("button", { name: "درج", exact: true }).click();
    await expect(editor).toHaveText("متن مقاله محصولات");
    await expect(editor.locator("a")).toHaveAttribute("href", "/support");
    await editor.locator("a").click();
    await page.getByRole("button", { name: "حذف پیوند", exact: true }).click();
    await expect(editor.locator("a")).toHaveCount(0);
  });
  test("images can be edited in place and new images start with empty metadata", async ({
    page,
  }) => {
    await openExisting(page);
    const img = page.locator(".tiptap img");
    await img.click();
    await page
      .getByRole("button", { name: "ویرایش تصویر", exact: true })
      .click();
    const panel = page.getByRole("group", { name: "تنظیمات تصویر" });
    await expect(panel.getByLabel("زیرنویس تصویر")).not.toHaveValue("");
    await panel.getByLabel("زیرنویس تصویر").fill("زیرنویس اصلاح‌شده");
    await panel
      .getByRole("button", { name: "اعمال تغییرات تصویر", exact: true })
      .click();
    await expect(img).toHaveCount(1);
    await expect(img).toHaveAttribute("title", "زیرنویس اصلاح‌شده");
    await page.locator(".tiptap > p").first().click();
    await page.getByRole("button", { name: "تصویر", exact: true }).click();
    await expect(panel.getByLabel("زیرنویس تصویر")).toHaveValue("");
    await expect(panel.getByLabel("متن جایگزین تصویر")).toHaveValue("");
    await panel.getByRole("button", { name: "بستن", exact: true }).click();
    await img.click();
    await page
      .getByRole("button", { name: "حذف تصویر از متن", exact: true })
      .click();
    await expect(img).toHaveCount(0);
    await page.getByRole("button", { name: "واگرد", exact: true }).click();
    await expect(img).toHaveCount(1);
  });
  test("upload locks the editor and metadata Enter inserts without submitting the post", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/admin/blog/new");
    await page
      .getByLabel("عنوان مقاله", { exact: true })
      .fill("آزمایش بارگذاری");
    await page.getByLabel("نامک (نشانی مقاله)").fill("editor-upload-test");
    const editor = page.getByRole("textbox", {
      name: "متن مقاله",
      exact: true,
    });
    await editor.fill("متن اولیه");
    await editor.press("Control+End");
    let release: () => void = () => {};
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/admin/media", async (route) => {
      await waiting;
      await route.fulfill({
        status: 201,
        json: { image: { url: "/images/hero/laptop-2026.png" } },
      });
    });
    await page.getByRole("button", { name: "تصویر", exact: true }).click();
    const panel = page.getByRole("group", { name: "تنظیمات تصویر" });
    await panel.getByLabel("انتخاب تصویر", { exact: true }).setInputFiles({
      name: "image.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake image; storage response mocked"),
    });
    try {
      await expect(editor).toHaveAttribute("contenteditable", "false");
      await expect(
        panel.getByRole("button", { name: "بستن", exact: true }),
      ).toBeDisabled();
      await expect(
        page
          .locator("button[type=submit]")
          .filter({ hasText: "در حال بارگذاری تصویر" }),
      ).toBeDisabled();
    } finally {
      release();
    }
    await expect(
      panel.getByRole("button", { name: "درج", exact: true }),
    ).toBeEnabled();
    await panel.getByLabel("زیرنویس تصویر").fill("تصویر آزمایشی");
    await panel.getByLabel("زیرنویس تصویر").press("Enter");
    await expect(editor.locator("img")).toHaveAttribute(
      "title",
      "تصویر آزمایشی",
    );
    await expect(page).toHaveURL(/admin\/blog\/new$/);
    await expect(editor).toHaveAttribute("contenteditable", "true");
  });
  test("saving keeps feedback and undo history, and consecutive edits do not conflict", async ({
    page,
  }) => {
    await openExisting(page);
    const editor = page.getByRole("textbox", {
      name: "متن مقاله",
      exact: true,
    });
    await editor.press("Control+End");
    await editor.press("Enter");
    await editor.pressSequentially("نوشته آزمایش ذخیره");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(page.locator("form").getByRole("status")).toContainText(
      "مقاله ذخیره شد",
    );
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "واگرد", exact: true }),
    ).toBeEnabled();
    await page.getByLabel("خلاصه مقاله").fill("خلاصه اصلاح‌شده در ذخیره دوم");
    await page
      .getByRole("button", { name: "ذخیره مقاله", exact: true })
      .click();
    await expect(page.locator("form").getByRole("status")).toContainText(
      "مقاله ذخیره شد",
    );
    await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel("خلاصه مقاله")).toHaveValue(
      "خلاصه اصلاح‌شده در ذخیره دوم",
    );
    await expect(page.locator(".tiptap")).toContainText("نوشته آزمایش ذخیره");
    await expect(
      page.getByText("تغییرات ذخیره نشده", { exact: true }),
    ).toHaveCount(0);
  });
});
