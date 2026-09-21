import { expect, test } from "@playwright/test";

for (const empty of [false, true]) {
  test(`category carousel hydrates while loading, then handles ${empty ? "empty" : "populated"} results`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const hydrationErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat|server rendered HTML/i.test(message.text())) {
        hydrationErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => hydrationErrors.push(error.message));

    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    await page.route("**/api/categories/tree", async (route) => {
      await pending;
      await route.fulfill({ json: empty ? [] : Array.from({ length: 16 }, (_, index) => ({
        _id: `category-${index}`, name: `دسته‌بندی ${index.toLocaleString("fa-IR")}`,
        slug: `category-${index}`, icon: "Laptop", showOnHome: true, children: [],
      })) });
    });

    const response = await page.goto("/");
    const html = await response!.text();
    expect(html).not.toMatch(/<button[^>]*aria-label="دسته‌بندی‌های (قبلی|بعدی)"/);
    const rail = page.getByLabel("فهرست افقی دسته‌بندی‌ها", { exact: true });
    const arrows = page.getByRole("button", { name: /دسته‌بندی‌های (قبلی|بعدی)/ });
    try {
      // Opening the menu confirms hydration completed while the request is pending.
      const trigger = page.getByRole("button", { name: "دسته‌بندی‌ها", exact: true });
      await trigger.hover();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(rail.locator(".animate-pulse")).toHaveCount(8);
      await expect(arrows).toHaveCount(0);
    } finally {
      release();
    }

    if (empty) {
      await expect(rail.getByText("هنوز دسته‌بندی‌ای برای نمایش ثبت نشده است.")).toBeVisible();
      await expect(arrows).toHaveCount(0);
    } else {
      await expect(rail.getByRole("link")).toHaveCount(16);
      await expect(arrows).toHaveCount(2);
      for (const arrow of await arrows.all()) {
        await expect(arrow).toBeEnabled();
        await expect(arrow).toHaveAttribute("aria-controls", await rail.getAttribute("id") as string);
      }
      await page.getByRole("button", { name: "دسته‌بندی‌های بعدی", exact: true }).click();
      await expect.poll(() => rail.evaluate((element) => Math.abs(element.scrollLeft))).toBeGreaterThan(100);
      await page.getByRole("button", { name: "دسته‌بندی‌های قبلی", exact: true }).click();
      await expect.poll(() => rail.evaluate((element) => Math.abs(element.scrollLeft))).toBeLessThan(10);
    }
    expect(hydrationErrors).toEqual([]);
  });
}
