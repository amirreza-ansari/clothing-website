import { expect, test } from "@playwright/test";
import mongoose from "mongoose";
import { defaultSiteContent } from "../../src/lib/site-defaults";

const uri = process.env.BLOG_SETUP_TEST_MONGODB_URI;

test.describe("first blog save", () => {
  test.skip(!uri, "Requires an empty isolated local blog setup database");
  test.describe.configure({ mode: "serial" });
  let connection: mongoose.Connection;
  let ownsDatabase = false;

  test.beforeEach(async () => {
    const target = new URL(uri!);
    expect(["localhost", "127.0.0.1"]).toContain(target.hostname);
    expect(target.pathname.endsWith("_test")).toBeTruthy();
    connection = await mongoose.createConnection(uri!).asPromise();
    expect(await connection.db!.listCollections().toArray()).toHaveLength(0);
    ownsDatabase = true;
  });

  test.afterEach(async () => {
    if (ownsDatabase) await connection.dropDatabase();
    ownsDatabase = false;
    await connection?.close();
  });

  for (const existingStorefront of [true, false]) {
    test(`initializes ${existingStorefront ? "legacy" : "empty"} database and saves without a manual migration`, async ({
      page,
    }) => {
      const storefront = connection.collection<{
        _id: string;
        key: string;
        content: typeof defaultSiteContent;
      }>("sitecontents");
      const legacyArticles = existingStorefront
        ? [{ ...defaultSiteContent.articles[0], title: "مقاله قدیمی محفوظ" }]
        : defaultSiteContent.articles;
      if (existingStorefront) {
        await storefront.insertOne({
          _id: "storefront",
          key: "storefront",
          content: {
            ...defaultSiteContent,
            articles: legacyArticles,
            navigation: [{ href: "/blog", label: "مجله لپ ایران" }],
          },
        });
      }
      await page.goto("/admin/login");
      await page.getByLabel("رمز عبور").fill(process.env.ADMIN_E2E_PASSWORD!);
      await page.getByRole("button", { name: "ورود به داشبورد" }).click();
      await expect(page).toHaveURL(/admin\/overview/);
      await page.goto("/admin/blog/new");
      await page
        .getByLabel("عنوان مقاله", { exact: true })
        .fill("اولین مقاله جدید");
      await page.getByLabel("نامک (نشانی مقاله)").fill("first-admin-post");
      await page
        .getByRole("textbox", { name: "متن مقاله", exact: true })
        .fill("محتوای مقاله بدون نیاز به راه‌اندازی دستی ذخیره می‌شود.");
      await page
        .getByRole("button", { name: "ذخیره مقاله", exact: true })
        .click();
      await expect(page).toHaveURL(/admin\/blog\/[a-f\d]{24}$/);
      await expect(page.locator("form").getByRole("alert")).toHaveCount(0);

      const posts = connection.collection("blogposts");
      const config = await storefront.findOne({ _id: "storefront" });
      expect(config?.content.blogMigratedAt).toBeTruthy();
      expect(config?.content.articles).toEqual(legacyArticles);
      for (const article of legacyArticles) {
        expect(await posts.findOne({ legacyKey: article.slug })).toMatchObject({
          title: article.title,
          slug: article.slug,
        });
      }
      expect(await posts.countDocuments()).toBe(legacyArticles.length + 1);
      expect(
        (await posts.indexes()).find((index) => index.key.slugs === 1)?.unique,
      ).toBe(true);

      // Subsequent saves keep the migration marker and imported content intact.
      await page
        .getByLabel("خلاصه مقاله")
        .fill("ویرایش پس از راه‌اندازی خودکار");
      await page
        .getByRole("button", { name: "ذخیره مقاله", exact: true })
        .click();
      await expect(page.locator("form").getByRole("status")).toContainText(
        "مقاله ذخیره شد",
      );
      expect(await posts.countDocuments()).toBe(legacyArticles.length + 1);
      expect(
        (await storefront.findOne({ _id: "storefront" }))?.content
          .blogMigratedAt,
      ).toBe(config?.content.blogMigratedAt);
      expect(await posts.findOne({ slug: "first-admin-post" })).toMatchObject({
        summary: "ویرایش پس از راه‌اندازی خودکار",
      });
    });
  }
});
