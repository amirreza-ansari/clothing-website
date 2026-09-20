import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { connectDB } from "../../src/lib/db";
import { consumeCommentLimit } from "../../src/lib/blog/comment-limit";
import { migrateBlog } from "../../src/lib/blog/migrate";
import {
  findPost,
  getComments,
  listPosts,
  popularPosts,
  relatedPosts,
  adjacentPosts,
  serializePost,
} from "../../src/lib/blog/data";
import {
  BlogPostModel,
  BlogCategoryModel,
  BlogCommentModel,
  BlogGuardModel,
} from "../../src/models/Blog";
import { SiteContentModel } from "../../src/models/SiteContent";
import { defaultSiteContent } from "../../src/lib/site-defaults";
const uri = process.env.BLOG_TEST_MONGODB_URI;
test(
  "blog migration, visibility, slug ownership, search, and moderation persist correctly",
  { skip: !uri },
  async () => {
    const url = new URL(uri!);
    assert.ok(
      ["localhost", "127.0.0.1"].includes(url.hostname) &&
        url.pathname.endsWith("_test"),
      "Use a disposable local database ending in _test",
    );
    process.env.MONGODB_URI = uri;
    await connectDB();
    assert.equal(
      (await mongoose.connection.db!.listCollections().toArray()).length,
      0,
      "Integration database must be empty",
    );
    try {
      await SiteContentModel.createIndexes();
      await SiteContentModel.create({
        _id: "storefront",
        key: "storefront",
        content: {
          ...defaultSiteContent,
          navigation: [{ href: "/blog", label: "مجله لپ ایران" }],
        },
      });
      // First saves can arrive together without a deployment migration command.
      const imports = await Promise.all(
        Array.from({ length: 4 }, () => migrateBlog()),
      );
      assert.equal(
        imports.reduce((total, count) => total + count, 0),
        3,
      );
      assert.equal(await BlogPostModel.countDocuments(), 3);
      for (const model of [
        BlogPostModel,
        BlogCategoryModel,
        BlogCommentModel,
        BlogGuardModel,
      ])
        assert.ok((await model.collection.indexes()).length > 1);
      const permits = await Promise.all(
        Array.from({ length: 8 }, () =>
          consumeCommentLimit("integration-client", 1800000000000),
        ),
      );
      assert.equal(permits.filter(Boolean).length, 5);
      assert.equal(
        await consumeCommentLimit("integration-client", 1800000600000),
        true,
      );
      assert.equal(await migrateBlog(), 0);
      const first = await BlogPostModel.findOne({ slug: "choose-a-laptop" });
      assert.ok(first);
      assert.equal(
        serializePost(first.toObject()).updatedAt,
        first.updatedAt.toISOString(),
      );
      assert.equal("_id" in serializePost(first.toObject()), false);
      await BlogPostModel.updateOne(
        { _id: first._id },
        {
          $set: {
            title: "ویرایش محفوظ",
            searchText: "کیبورد لپ تاپ",
            categoryId: "test-category",
            tags: ["آموزش"],
          },
        },
      );
      assert.equal(await migrateBlog(), 0);
      assert.equal(await BlogPostModel.countDocuments(), 3);
      assert.equal(
        (await BlogPostModel.findById(first._id))!.title,
        "ویرایش محفوظ",
      );
      assert.equal(
        (await SiteContentModel.findById("storefront").lean())!.content
          .navigation[0].label,
        "وبلاگ",
      );
      assert.equal((await listPosts({ q: "كيبورد" })).total, 1);
      assert.equal(
        (await listPosts({ category: "test-category", tag: "آموزش" })).total,
        1,
      );
      assert.equal((await listPosts({ limit: 1, page: 2 })).posts.length, 1);
      assert.equal((await listPosts({ q: ".*" })).total, 0);
      await BlogPostModel.updateOne(
        { _id: first._id },
        {
          $set: { slug: "renamed-guide" },
          $addToSet: { slugs: "renamed-guide" },
        },
      );
      assert.equal((await findPost("choose-a-laptop"))!.slug, "renamed-guide");
      await assert.rejects(
        BlogPostModel.create({
          title: "نام تکراری",
          slug: "choose-a-laptop",
          slugs: ["choose-a-laptop"],
          body: { type: "doc" },
        }),
      );
      await BlogPostModel.updateOne(
        { _id: first._id },
        {
          $set: {
            status: "scheduled",
            publishAt: new Date(Date.now() + 60000),
          },
        },
      );
      assert.equal(await findPost("renamed-guide"), null);
      assert.equal((await listPosts()).total, 2);
      await BlogPostModel.updateOne(
        { _id: first._id },
        { $set: { publishAt: new Date(Date.now() - 1000) } },
      );
      const published = await findPost("renamed-guide");
      assert.ok(published);
      assert.ok(
        (await listPosts({ admin: true, status: "published" })).posts.some(
          (p) => p.id === published.id,
        ),
      );
      assert.equal(
        (await listPosts({ admin: true, status: "scheduled" })).total,
        0,
      );
      const comment = await BlogCommentModel.create({
        postId: String(first._id),
        name: "خواننده",
        email: "private@example.com",
        text: "یک دیدگاه",
        status: "pending",
      });
      assert.equal((await getComments(String(first._id))).total, 0);
      await BlogCommentModel.updateOne(
        { _id: comment._id },
        { $set: { status: "approved", reply: "سپاس از شما" } },
      );
      const comments = await getComments(String(first._id));
      assert.equal(comments.total, 1);
      assert.equal(comments.comments[0].reply, "سپاس از شما");
      assert.equal("email" in comments.comments[0], false);
      assert.equal((await popularPosts(4))[0].id, String(first._id));
      assert.ok(
        (await relatedPosts(published, 3)).every((p) => p.id !== published.id),
      );
      const adjacent = await adjacentPosts(published);
      assert.notEqual(adjacent.previous?.id, published.id);
      await BlogPostModel.updateOne(
        { _id: first._id },
        { $set: { status: "trash" } },
      );
      assert.equal(await findPost("choose-a-laptop"), null);
      assert.ok(
        (await popularPosts(4)).every((p) => p.id !== String(first._id)),
      );
      const latestDraft = await BlogPostModel.create({
        title: "پیش‌نویس تازه",
        slug: "latest-draft",
        slugs: ["latest-draft"],
        status: "draft",
        body: { type: "doc" },
        publishAt: null,
      });
      const adminPage = await listPosts({ admin: true, limit: 1 });
      assert.equal(adminPage.posts[0].id, String(latestDraft._id));
      const lastPage = await listPosts({ page: 999, limit: 1 });
      assert.equal(lastPage.page, lastPage.pages);
      assert.equal(lastPage.posts.length, 1);
      assert.equal((await listPosts({ q: "no-results", page: 999 })).page, 1);
    } finally {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  },
);
