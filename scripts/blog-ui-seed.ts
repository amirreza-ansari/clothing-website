import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { migrateBlog } from "../src/lib/blog/migrate";
import {
  BlogPostModel,
  BlogCategoryModel,
  BlogCommentModel,
  BlogGuardModel,
} from "../src/models/Blog";
import { SiteContentModel } from "../src/models/SiteContent";
import {
  defaultBlogSettings,
  normalizeSearch,
  plainText,
} from "../src/lib/blog/content";
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set a disposable test database URI");
  const url = new URL(uri);
  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    !url.pathname.endsWith("_test")
  )
    throw new Error("Only local _test databases are allowed");
  await connectDB();
  if ((await mongoose.connection.db!.listCollections().toArray()).length)
    throw new Error("Database must be empty");
  for (const model of [
    BlogPostModel,
    BlogCategoryModel,
    BlogCommentModel,
    BlogGuardModel,
    SiteContentModel,
  ])
    await model.createIndexes();
  await migrateBlog();
  const category = await BlogCategoryModel.create({
    name: "آموزش",
    slug: "tutorials",
  });
  await BlogPostModel.updateMany(
    {},
    { $set: { categoryId: String(category._id) } },
  );
  const sample = await BlogPostModel.findOne().lean();
  const { _id, __v, legacyKey, ...base } = sample!;
  void _id;
  void __v;
  void legacyKey;
  const extra = {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "از کجا شروع کنیم؟" }],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "انتخاب آگاهانه با شناخت نیازهای روزمره آغاز می‌شود. در این راهنما نکات مهم انتخاب و نگهداری لپ‌تاپ را با هم بررسی می‌کنیم.",
          },
        ],
      },
      {
        type: "image",
        attrs: {
          src: "/images/hero/laptop-2026.png",
          alt: "لپ‌تاپ برای کار روزمره",
          title: "شناخت نیازها، اولین قدم انتخاب",
        },
      },
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "نکته‌های کاربردی" }],
      },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  { type: "text", text: "مشخصات مدل دقیق را بررسی کنید." },
                ],
              },
            ],
          },
          {
            type: "listItem",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "کیبورد و نمایشگر را با نیاز خود مقایسه کنید.",
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: "table",
        content: [
          {
            type: "tableRow",
            content: [
              {
                type: "tableHeader",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "ویژگی" }],
                  },
                ],
              },
              {
                type: "tableHeader",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "نکته" }],
                  },
                ],
              },
            ],
          },
          {
            type: "tableRow",
            content: [
              {
                type: "tableCell",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "وزن" }],
                  },
                ],
              },
              {
                type: "tableCell",
                content: [
                  {
                    type: "paragraph",
                    content: [
                      { type: "text", text: "وزن شارژر را نیز در نظر بگیرید." },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
  for (const [i, title] of [
    "راهنمای انتخاب لپ‌تاپ برای طراحان",
    "راه‌های نگهداری بهتر از باتری لپ‌تاپ",
    "مقایسه لپ‌تاپ‌های مناسب کار روزمره",
  ].entries()) {
    await BlogPostModel.create({
      ...base,
      slug: `blog-ui-${i}`,
      slugs: [`blog-ui-${i}`],
      title,
      categoryId: String(category._id),
      body: extra,
      authorBio:
        "در تحریریه لامرد لپ‌تاپ، راهنماهای کاربردی برای انتخاب آگاهانه فناوری می‌نویسیم.",
      tags: ["آموزش", "لپ‌تاپ"],
      searchText: normalizeSearch(`${title} ${plainText(extra)}`),
      publishAt: new Date(Date.now() - (i + 1) * 86400000),
      cover: [
        "/images/hero/gaming-laptop1.png",
        "/images/promo/accessories.png",
        "/images/hero/laptop-2026.png",
      ][i],
    });
  }
  await SiteContentModel.updateOne(
    { _id: "storefront" },
    {
      $set: {
        "content.blog": {
          ...defaultBlogSettings,
          socials: [
            { label: "اینستاگرام", url: "https://instagram.com" },
            { label: "تلگرام", url: "https://t.me" },
          ],
        },
      },
    },
  );
  console.log("Blog UI fixtures ready.");
}
main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
