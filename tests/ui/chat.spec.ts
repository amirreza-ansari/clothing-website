import { expect, test, type Page } from "@playwright/test";

const card = { id: "507f1f77bcf86cd799439011", slug: "test-laptop", name: "لپ‌تاپ مناسب برنامه‌نویسی",
  image: "", price: 35000000, specs: ["Core i5", "۱۶ گیگابایت رم"], reason: "رم مناسب برای چند برنامه هم‌زمان" };
const reply = { status: "ok", answer: "این گزینه را بررسی کنید.", products: [card] };

async function mockChat(page: Page, respond?: (body: Record<string, unknown>) => Promise<unknown>) {
  await page.route("**/api/categories/tree", route => route.fulfill({ json: [] }));
  await page.route("**/api/products**", route => route.fulfill({ json: { products: [], totalCount: 0, totalPages: 0, currentPage: 1 } }));
  await page.route("**/api/chat", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { enabled: true } });
    return route.fulfill({ json: respond ? await respond(route.request().postDataJSON()) : reply });
  });
}

async function openChat(page: Page) {
  await page.getByRole("button", { name: "مشاور خرید", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "پیام شما" })).toBeFocused();
}

test("Persian assistant shows server cards, restores tab history, and supports keyboard/clear", async ({ page }) => {
  const requests: Record<string, unknown>[] = [];
  await mockChat(page, async body => { requests.push(body); return reply; });
  await page.goto("/products");
  const launcher = await page.getByRole("button", { name: "مشاور خرید", exact: true }).boundingBox();
  expect(launcher!.x).toBeGreaterThan(page.viewportSize()!.width / 2);
  await openChat(page);
  const panel = await page.getByRole("dialog").boundingBox();
  expect(Math.abs(page.viewportSize()!.width - panel!.x - panel!.width - 24)).toBeLessThan(2);
  const input = page.getByRole("textbox", { name: "پیام شما" });
  await page.getByRole("button", { name: "انتخاب لپ‌تاپ", exact: true }).click();
  await expect(input).toHaveValue("برای خرید لپ‌تاپ راهنمایی می‌خواهم.");
  await expect(input).toBeFocused();
  expect(requests).toHaveLength(0);
  await input.fill("لپ‌تاپ برنامه‌نویسی تا ۴۰ میلیون");
  await input.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("۳۵٬۰۰۰٬۰۰۰ تومان")).toBeVisible();
  const productLink = dialog.getByRole("link", { name: /لپ‌تاپ مناسب برنامه‌نویسی/ });
  await expect(productLink).toHaveAttribute("href", "/product/test-laptop");
  await expect(dialog).toHaveAttribute("dir", "rtl");
  await input.fill("گزینه ارزان‌تر دارید؟");
  await input.press("Enter");
  await expect(dialog.getByText(reply.answer, { exact: true })).toHaveCount(2);
  expect((requests[1].history as { content: string }[])[1].content).toContain(card.name);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "مشاور خرید", exact: true })).toBeFocused();
  await page.reload();
  await openChat(page);
  await expect(page.getByRole("dialog").getByText(reply.answer, { exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "پاک کردن گفتگو" }).click();
  await expect(page.getByText(reply.answer, { exact: true })).toHaveCount(0);
});

test("mobile panel fits viewport, traps focus, and preserves history on navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await mockChat(page);
  await page.goto("/products");
  await openChat(page);
  await page.getByRole("textbox", { name: "پیام شما" }).fill("لپ‌تاپ تا ۴۰ میلیون");
  // Keyboard submission also avoids the development-tools launcher overlapping
  // this lower-left control on small viewports; pointer submission is tested above.
  await page.getByRole("textbox", { name: "پیام شما" }).press("Enter");
  await expect(page.getByText(card.name)).toBeVisible();
  const box = await page.getByRole("dialog").boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(391);
  await page.keyboard.press("Tab");
  expect(await page.getByRole("dialog").evaluate(el => el.contains(document.activeElement))).toBe(true);
  await page.screenshot({ path: "/tmp/lamerd-chat-mobile.png", fullPage: true });
  await page.getByRole("link", { name: "همه محصولات", exact: true }).click();
  await openChat(page);
  await expect(page.getByText(card.name)).toBeVisible();
});

test("pending submits cannot duplicate and provider failure offers useful links without retries", async ({ page }) => {
  let release!: () => void;
  let calls = 0;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await mockChat(page, async () => { calls++; await gate; return { status: "budget", answer: "مشاور فعلاً در دسترس نیست.", products: [] }; });
  await page.goto("/products");
  await openChat(page);
  await page.getByRole("textbox", { name: "پیام شما" }).fill("سلام");
  await page.getByRole("button", { name: "ارسال پیام" }).click();
  await expect(page.getByRole("status").filter({ hasText: "در حال بررسی" })).toBeVisible();
  await expect(page.getByRole("button", { name: "ارسال پیام" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "پاک کردن گفتگو" })).toBeDisabled();
  release();
  await expect(page.getByText("مشاور فعلاً در دسترس نیست.")).toBeVisible();
  expect(calls).toBe(1);
  await expect(page.getByRole("dialog").getByRole("link", { name: "پرسش‌های متداول و پشتیبانی" })).toHaveAttribute("href", "/support");
});

test("disabled config and excluded authentication routes never show the assistant", async ({ page }) => {
  await page.route("**/api/chat", route => route.fulfill({ json: { enabled: false } }));
  await page.goto("/products");
  await expect(page.getByRole("button", { name: "مشاور خرید", exact: true })).toHaveCount(0);
  await mockChat(page);
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "مشاور خرید", exact: true })).toHaveCount(0);
});
