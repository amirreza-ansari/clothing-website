import { expect, test, type Page } from "@playwright/test";
import { defaultAdminNotes, nextNoteReview } from "../../src/lib/admin-notes";

// Use only an isolated database/server: this suite edits and deletes starter notes.
const password = process.env.ADMIN_E2E_PASSWORD;
test.describe("admin notes", () => {
  test.skip(!password, "Set ADMIN_E2E_PASSWORD for an isolated admin server");
  test.describe.configure({ mode: "serial" });
  async function login(page: Page) {
    await page.goto("/admin/login");
    await page.getByLabel("رمز عبور").fill(password!);
    await page.getByRole("button", { name: "ورود به داشبورد" }).click();
    await expect(page).toHaveURL(/admin\/overview/);
    await page.goto("/admin/notes");
  }

  test("requires admin authentication", async ({ page }) => {
    await page.goto("/admin/notes");
    await expect(page).toHaveURL(/admin\/login/);
  });

  test("seeds service links once and preserves edits and deletion across visits", async ({ page }) => {
    await login(page);
    await expect(page.locator("article")).toHaveCount(defaultAdminNotes.length);
    for (const note of defaultAdminNotes) {
      const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: note.title, exact: true }) });
      await expect(card.getByRole("link", { name: "رفتن به وب‌سایت" })).toHaveAttribute("href", note.url);
      await expect(card.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer");
    }
    const card = page.getByRole("article").filter({ hasText: "هاست ایران — دامنه فروشگاه" });
    await card.getByText("ویرایش یادداشت", { exact: true }).click();
    await card.getByRole("textbox", { name: "متن یادداشت", exact: true }).fill("یادداشت تمدید دامنه ویرایش شد");
    await card.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(card.locator("p").first()).toHaveText("یادداشت تمدید دامنه ویرایش شد");
    await page.reload();
    await expect(card).toContainText("یادداشت تمدید دامنه ویرایش شد");
    await expect(page.locator("article")).toHaveCount(defaultAdminNotes.length);
    await card.getByText("ویرایش یادداشت", { exact: true }).click();
    page.once("dialog", dialog => dialog.accept());
    await card.getByRole("button", { name: "حذف یادداشت", exact: true }).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(card).toHaveCount(0);
    await expect(page.locator("article")).toHaveCount(defaultAdminNotes.length - 1);
  });

  test("creates, validates, checks, completes and deletes a persistent reminder", async ({ page }) => {
    await login(page);
    const create = page.locator("details").filter({ has: page.locator("summary", { hasText: "افزودن یادداشت" }) });
    await create.locator("summary").click();
    await create.getByLabel("عنوان", { exact: true }).fill("یادآوری آزمایشی");
    await create.getByRole("textbox", { name: "متن یادداشت", exact: true }).fill("پیگیری تمدید سرویس");
    await create.getByLabel("پیوند وب‌سایت (اختیاری)").fill("javascript:alert(1)");
    await create.getByRole("button", { name: "ایجاد یادداشت" }).click();
    await expect(create.getByRole("alert")).toBeVisible();
    await create.getByLabel("عنوان", { exact: true }).fill("یادآوری آزمایشی");
    await create.getByRole("textbox", { name: "متن یادداشت", exact: true }).fill("پیگیری تمدید سرویس");
    await create.getByLabel("پیوند وب‌سایت (اختیاری)").fill("https://example.com/");
    await create.getByLabel("تاریخ یادآوری (میلادی، اختیاری)").fill("2020-01-01");
    await create.getByLabel("تاریخ تمدید / انقضا (میلادی، اختیاری)").fill("2099-01-01");
    await create.getByRole("button", { name: "ایجاد یادداشت" }).click();
    const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "یادآوری آزمایشی", exact: true }) });
    await expect(card).toContainText("نیازمند پیگیری");
    await page.reload();
    await expect(card).toContainText("پیگیری تمدید سرویس");
    await card.getByRole("button", { name: "بررسی شد؛ یادآوری هفته آینده" }).click();
    await expect(card.getByRole("status")).toContainText("بررسی ثبت شد");
    await expect(card).toContainText("در انتظار پیگیری");
    await page.reload();
    await card.getByText("ویرایش یادداشت", { exact: true }).click();
    await expect(card.getByLabel("تاریخ یادآوری (میلادی، اختیاری)")).toHaveValue(nextNoteReview());
    await expect(card.getByLabel("تاریخ تمدید / انقضا (میلادی، اختیاری)")).toHaveValue("2099-01-01");
    await card.getByLabel("انجام شده", { exact: true }).check();
    await card.getByRole("button", { name: "ذخیره تغییرات", exact: true }).click();
    await expect(card.getByRole("button", { name: "بررسی شد؛ یادآوری هفته آینده" })).toHaveCount(0);
    await page.reload();
    await card.getByText("ویرایش یادداشت", { exact: true }).click();
    await expect(card.getByLabel("انجام شده", { exact: true })).toBeChecked();
    page.once("dialog", dialog => dialog.accept());
    await card.getByRole("button", { name: "حذف یادداشت", exact: true }).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(card).toHaveCount(0);
  });

  test("mobile navigation and notes fit the viewport in both themes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    await page.getByRole("button", { name: "باز کردن منوی مدیریت" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "یادداشت‌ها", exact: true }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page.getByRole("heading", { name: "یادداشت‌ها و یادآوری‌ها" })).toBeVisible();
    await page.getByText("ویرایش یادداشت", { exact: true }).first().click();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => document.documentElement.classList.toggle("dark", theme === "dark"), theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
      await page.screenshot({ path: `/tmp/lamerd-notes-mobile-${theme}.png`, fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: "/tmp/lamerd-notes-desktop.png", fullPage: true });
  });
});
