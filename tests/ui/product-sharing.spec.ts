import { expect, test } from "@playwright/test";
import mongoose from "mongoose";

const uri = process.env.PRODUCT_SHARING_UI_TEST_MONGODB_URI;
const name = "لپ‌تاپ آزمایشی برای اشتراک‌گذاری";
const productPath = `/product/${encodeURIComponent("لپ‌تاپ-اشتراک")}`;

test.describe("product sharing", () => {
  test.skip(!uri, "Requires a server using an empty isolated local product sharing database");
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
    await connection.collection("products").insertOne({
      name, slug: "لپ‌تاپ-اشتراک", brand: "ASUS", categoryId,
      price: 50000000, discountPercent: 0, stock: 3, reservedStock: 0, rating: 4,
      warranty: "گارانتی آزمایشی", images: [], colors: [], specs: {},
    });
    await connection.db!.collection<{ _id: string; key: string; content: { blogMigratedAt: string } }>("sitecontents")
      .insertOne({ _id: "storefront", key: "storefront", content: { blogMigratedAt: new Date().toISOString() } });
  });

  test.afterAll(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    await connection?.close();
  });

  test("copies the clean Persian product URL and opens social recipient pickers", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${productPath}?utm_source=test#specs`);
    await page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const url = new URL(productPath, page.url()).href;
    await expect(dialog.getByLabel("لینک محصول", { exact: true })).toHaveValue(url);
    await dialog.getByRole("button", { name: "کپی لینک", exact: true }).click();
    await expect(dialog.getByRole("status")).toHaveText("لینک محصول کپی شد.");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);

    for (const [label, host] of [["واتساپ", "wa.me"], ["تلگرام", "t.me"]]) {
      await context.route(`https://${host}/**`, (route) => route.fulfill({ body: "Sharing destination" }));
      const popupPromise = page.waitForEvent("popup");
      await dialog.getByRole("link", { name: `اشتراک‌گذاری در ${label}` }).click();
      const popup = await popupPromise;
      await popup.waitForLoadState();
      const destination = new URL(popup.url());
      expect(destination.hostname).toBe(host);
      expect(destination.searchParams.get("text")).toBe(host === "wa.me" ? `${name}\n${url}` : name);
      if (host === "t.me") expect(destination.searchParams.get("url")).toBe(url);
      expect(await popup.evaluate(() => window.opener === null)).toBe(true);
      await popup.close();
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true })).toBeFocused();
  });

  test("Instagram copies the link before opening the inbox", async ({ page, context }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        writeText: async (value: string) => { sessionStorage.setItem("shared-product-url", value); },
      } });
    });
    await context.route("https://www.instagram.com/**", (route) => route.fulfill({ body: "Instagram inbox" }));
    await page.goto(productPath);
    await page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true }).click();
    const popupPromise = page.waitForEvent("popup");
    await page.getByRole("button", { name: "کپی لینک و باز کردن اینستاگرام" }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL("https://www.instagram.com/direct/inbox/");
    expect(await page.evaluate(() => sessionStorage.getItem("shared-product-url"))).toBe(new URL(productPath, page.url()).href);
    await expect(page.getByRole("dialog").getByRole("status")).toContainText("لینک کپی شد");
    expect(await popup.evaluate(() => window.opener === null)).toBe(true);
    await popup.close();
  });

  test("clipboard denial leaves a selected link for manual copying", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); },
      } });
    });
    await page.goto(productPath);
    await page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true }).click();
    await page.getByRole("button", { name: "کپی لینک", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("status")).toContainText("کپی خودکار انجام نشد");
    const input = dialog.getByLabel("لینک محصول", { exact: true });
    await expect(input).toBeFocused();
    expect(await input.evaluate((element: HTMLInputElement) => element.selectionEnd! - element.selectionStart!)).toBe((await input.inputValue()).length);
    await expect(dialog.getByRole("button", { name: "لینک کپی شد", exact: true })).toHaveCount(0);
  });

  test("native sharing passes product data and treats cancellation quietly", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { configurable: true, value: async (data: ShareData) => {
        sessionStorage.setItem("native-share", JSON.stringify(data));
        throw new DOMException("Cancelled", "AbortError");
      } });
    });
    await page.goto(productPath);
    await page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true }).click();
    const share = page.getByRole("button", { name: "اشتراک‌گذاری با سایر برنامه‌ها" });
    await share.click();
    await expect(share).toBeEnabled();
    await expect(page.getByRole("dialog").getByRole("status")).toBeEmpty();
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("native-share")!))).toEqual({
      title: name, text: name, url: new URL(productPath, page.url()).href,
    });
  });

  test("sharing fits a small viewport in light and dark themes", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(productPath);
    await page.getByRole("button", { name: "اشتراک‌گذاری محصول", exact: true }).click();
    for (const dark of [false, true]) {
      await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      const bounds = await dialog.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
      await expect(dialog.getByRole("button", { name: "کپی لینک", exact: true })).toBeInViewport();
      await expect(dialog.getByRole("button", { name: "کپی لینک", exact: true })).toHaveCSS("color", dark ? "rgb(241, 245, 249)" : "rgb(20, 36, 59)");
      await page.screenshot({ path: `/tmp/lapiran-product-share-${dark ? "dark" : "light"}.png`, animations: "disabled" });
    }
  });
});
