import "server-only";
import { connectDB } from "@/lib/db";
import { defaultSiteContent } from "@/lib/site-defaults";
import { SiteContentModel } from "@/models/SiteContent";
import { BlogPostModel } from "@/models/Blog";
import { legacyPost, normalizeSearch, plainText } from "./content";
export async function migrateBlog() {
  await connectDB();
  const stored = await SiteContentModel.findById("storefront").lean();
  if (stored?.content.blogMigratedAt) return 0;
  const content = stored?.content ?? defaultSiteContent;
  const timestamp = new Date().toISOString();
  let imported = 0;
  for (const [i, article] of content.articles.entries()) {
    const post = legacyPost(article, i, timestamp);
    const { id, commentCount, ...data } = post;
    void id;
    void commentCount;
    const result = await BlogPostModel.updateOne(
      { legacyKey: article.slug },
      {
        $setOnInsert: {
          ...data,
          legacyKey: article.slug,
          searchText: normalizeSearch(
            `${post.title} ${post.summary} ${plainText(post.body)}`,
          ),
        },
      },
      { upsert: true, timestamps: false },
    );
    imported += result.upsertedCount;
  }
  await SiteContentModel.updateOne(
    { _id: "storefront" },
    { $setOnInsert: { key: "storefront", content: defaultSiteContent } },
    { upsert: true },
  );
  await SiteContentModel.updateOne(
    { _id: "storefront" },
    {
      $set: {
        "content.blogMigratedAt": timestamp,
        "content.navigation": content.navigation.map((link) =>
          link.href === "/blog" && /مجله|راهنما/.test(link.label)
            ? { ...link, label: "وبلاگ" }
            : link,
        ),
      },
    },
  );
  return imported;
}
