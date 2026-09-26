import { expect, test, type Locator, type Page } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.PRODUCT_GALLERY_UI_TEST_MONGODB_URI;
const images = ["/images/hero/laptop-2026.png", "/images/hero/gaming-laptop1.png", "/images/hero/accessories.png", "/images/promo/gaming.png", "/images/promo/accessories.png", "/images/brands/hp.png", "/images/brands/asus.png", "/images/brands/dell.png"];
const fa = (value: number) => value.toLocaleString("fa-IR");

async function openViewer(page: Page, slug = "gallery-many") {
  await page.goto(`/product/${slug}`);
  await page.getByRole("button", { name: "مشاهده تصاویر محصول", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

async function drag(page: Page, element: Locator, dx: number, dy = 0) {
  const bounds = (await element.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up();
}

test.describe("product gallery", () => {
  test.skip(!uri, "Requires a server using an empty isolated local product gallery database");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;

  test.beforeAll(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
    const categoryId = new mongoose.Types.ObjectId();
    await connection.collection("categories").insertOne({ _id: categoryId, name: "لپ‌تاپ", slug: "laptop", parentId: null });
    await connection.collection("products").insertMany([
      { slug: "gallery-many", images },
      { slug: "gallery-single", images: images.slice(0, 1) },
      { slug: "gallery-empty", images: [] },
      { slug: "gallery-broken", images: ["/images/gallery-missing.png", images[0]] },
    ].map((product) => ({ ...product, name: "لپ‌تاپ آزمایشی گالری تصاویر", brand: "HP", categoryId, price: 50000000, discountPercent: 0, stock: 3, reservedStock: 0, rating: 0, colors: [], specs: {}, pricing: { mode: "fixed" } })));
    await connection.db!.collection<{ _id: string; key: string; content: { blogMigratedAt: string } }>("sitecontents")
      .insertOne({ _id: "storefront", key: "storefront", content: { blogMigratedAt: new Date().toISOString() } });
  });

  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test.beforeEach(async ({ page }) => {
    await page.route("**/api/chat", (route) => route.fulfill({ json: { enabled: false } }));
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("opens the selected image, wraps navigation, and restores focus and scrolling", async ({ page }) => {
    await page.goto("/product/gallery-many");
    const gallery = page.getByRole("region", { name: "تصاویر محصول", exact: true });
    await gallery.getByRole("button", { name: "تصویر ۲", exact: true }).click();
    const opener = gallery.getByRole("button", { name: "مشاهده تصاویر محصول", exact: true });
    await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۲ از ۸");
    await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
    const close = dialog.getByRole("button", { name: "بستن نمایش تصاویر" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "همه تصاویر", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۱ از ۸");
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۸ از ۸");
    await expect(dialog.getByRole("button", { name: "تصویر ۸", exact: true })).toBeInViewport();
    const next = dialog.getByRole("button", { name: "تصویر بعدی", exact: true });
    await next.click();
    await expect(next).toBeFocused();
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۱ از ۸");
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۲ از ۸");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await expect(gallery.getByRole("button", { name: "تصویر ۲", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("grid selection keeps the gallery synchronized and preserves focus", async ({ page }) => {
    const dialog = await openViewer(page);
    await dialog.getByRole("button", { name: "همه تصاویر", exact: true }).click();
    await expect(dialog.getByRole("button", { name: "نمایش تصویر ۱", exact: true })).toBeFocused();
    await page.screenshot({ path: "/tmp/lapiran-gallery-grid.png", animations: "disabled" });
    await dialog.getByRole("button", { name: "نمایش تصویر ۵", exact: true }).click();
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۵ از ۸");
    await expect(dialog.getByRole("button", { name: "همه تصاویر", exact: true })).toBeFocused();
    await dialog.getByRole("button", { name: "بستن نمایش تصاویر" }).click();
    await expect(page.getByRole("button", { name: "تصویر ۵", exact: true })).toHaveAttribute("aria-pressed", "true");
    const all = page.getByRole("button", { name: "مشاهده همه تصاویر" });
    await all.click();
    await expect(dialog.getByRole("group", { name: "همه تصاویر محصول" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(all).toBeFocused();
  });

  test("zoom supports bounded dragging and resets on navigation, grid, and reopen", async ({ page }) => {
    const dialog = await openViewer(page);
    const zoom = dialog.getByRole("button", { name: "بزرگنمایی دو برابر", exact: true });
    await zoom.click();
    await expect(zoom).toHaveAttribute("aria-pressed", "true");
    const image = dialog.getByRole("button", { name: "کوچک‌نمایی تصویر", exact: true });
    await drag(page, image, 110, 50);
    await expect(zoom).toHaveAttribute("aria-pressed", "true");
    const transformed = image.locator("span").first();
    await expect(transformed).not.toHaveCSS("transform", "matrix(2, 0, 0, 2, 0, 0)");
    await drag(page, image, 2000, 2000);
    const transform = await transformed.evaluate((element) => {
      const matrix = new DOMMatrix(getComputedStyle(element).transform);
      return { x: matrix.m41, y: matrix.m42 };
    });
    const bounds = (await image.boundingBox())!;
    expect(Math.abs(transform.x)).toBeLessThanOrEqual(bounds.width / 2);
    expect(Math.abs(transform.y)).toBeLessThanOrEqual(bounds.height / 2);
    expect(transform.x).toBeCloseTo(bounds.width / 2, 0);
    expect(transform.y).toBeCloseTo(bounds.height / 2, 0);
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۱ از ۸");
    await page.keyboard.press("ArrowLeft");
    await expect(zoom).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("ArrowRight");
    await expect(zoom).toHaveAttribute("aria-pressed", "false");
    await dialog.getByRole("button", { name: "بزرگنمایی تصویر", exact: true }).click();
    await expect(zoom).toHaveAttribute("aria-pressed", "true");
    await dialog.getByRole("button", { name: "همه تصاویر", exact: true }).click();
    await dialog.getByRole("button", { name: "بازگشت به تصویر", exact: true }).click();
    await expect(zoom).toHaveAttribute("aria-pressed", "false");
    await zoom.click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "مشاهده تصاویر محصول", exact: true }).click();
    await expect(zoom).toHaveAttribute("aria-pressed", "false");
  });

  test("touch swipes navigate and zoomed gestures pan without changing images", async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const dialog = await openViewer(page);
    const client = await context.newCDPSession(page);
    async function swipe() {
      const image = dialog.getByRole("button", { name: /^(بزرگنمایی تصویر|کوچک‌نمایی تصویر)$/ });
      const box = (await image.boundingBox())!;
      const x = box.x + box.width * 0.7;
      const y = box.y + box.height * 0.4;
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - 100, y }] });
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await swipe();
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۲ از ۸");
    const zoom = dialog.getByRole("button", { name: "بزرگنمایی دو برابر", exact: true });
    await expect(zoom).toHaveAttribute("aria-pressed", "false");
    await zoom.click();
    await swipe();
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۲ از ۸");
    await expect(zoom).toHaveAttribute("aria-pressed", "true");
    await client.detach();
  });

  test("empty, single, and failed images retain usable controls", async ({ page }) => {
    await page.goto("/product/gallery-empty");
    await expect(page.getByRole("button", { name: "مشاهده تصاویر محصول", exact: true })).toBeDisabled();
    await expect(page.getByText("تصویر در دسترس نیست", { exact: true }).first()).toBeVisible();
    let dialog = await openViewer(page, "gallery-single");
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۱ از ۱");
    await expect(dialog.getByRole("button", { name: "تصویر بعدی", exact: true })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "همه تصاویر", exact: true })).toHaveCount(0);
    await page.keyboard.press("Escape");
    dialog = await openViewer(page, "gallery-broken");
    await expect(dialog.getByRole("button", { name: "بزرگنمایی تصویر", exact: true })).toContainText("تصویر در دسترس نیست");
    await dialog.getByRole("button", { name: "تصویر بعدی", exact: true }).click();
    await expect(dialog.getByRole("status")).toHaveText("تصویر ۲ از ۲");
    await expect(dialog.getByRole("button", { name: "بزرگنمایی تصویر", exact: true }).locator("img")).toBeVisible();
  });

  test("gallery and viewer fit mobile, landscape, and desktop in both themes", async ({ page }) => {
    for (const [width, height] of [[320, 568], [844, 390], [1440, 1000]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/product/gallery-many");
      for (const dark of [false, true]) {
        await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        if (height > 500) await page.getByRole("region", { name: "تصاویر محصول", exact: true }).screenshot({ path: `/tmp/lapiran-gallery-card-${width}-${dark ? "dark" : "light"}.png`, animations: "disabled" });
        await page.getByRole("button", { name: "مشاهده تصاویر محصول", exact: true }).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toHaveCSS("background-color", "rgb(0, 0, 0)");
        expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth && element.scrollHeight <= element.clientHeight)).toBe(true);
        for (const label of ["بستن نمایش تصاویر", "همه تصاویر", "بزرگنمایی دو برابر", "تصویر بعدی"]) {
          await expect(dialog.getByRole("button", { name: label, exact: true })).toBeInViewport();
        }
        const image = dialog.getByRole("button", { name: "بزرگنمایی تصویر", exact: true });
        expect((await image.boundingBox())!.height).toBeGreaterThan(180);
        await expect(image.locator("img")).toHaveCSS("object-fit", "contain");
        await expect.poll(() => image.locator("img").evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
        await page.screenshot({ path: `/tmp/lapiran-gallery-${width}-${dark ? "dark" : "light"}.png`, animations: "disabled" });
        await dialog.getByRole("button", { name: "تصویر ۸", exact: true }).click();
        await expect(dialog.getByRole("status")).toHaveText(`تصویر ${fa(8)} از ${fa(8)}`);
        await page.keyboard.press("Escape");
      }
    }
  });
});
