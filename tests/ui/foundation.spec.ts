import { expect, test } from "@playwright/test";

test("renders the Persian RTL foundation", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fa-IR");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "یک شروع روشن." })).toBeVisible();
  await expect(page.getByText("۱۲٬۵۰۰٬۰۰۰ تومان")).toBeVisible();
});
