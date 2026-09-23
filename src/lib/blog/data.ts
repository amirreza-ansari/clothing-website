import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { getSiteContent } from "@/lib/site-content";
import {
  BlogPostModel,
  BlogCategoryModel,
  BlogCommentModel,
} from "@/models/Blog";
import { SiteContentModel } from "@/models/SiteContent";
import { rebrandDisplayContent } from "@/lib/site-branding";
import { defaultBlogSettings, legacyPost, normalizeSearch } from "./content";
import type {
  BlogCategory,
  BlogComment,
  BlogPost,
  BlogSettings,
  BlogNode,
  BlogStatus,
} from "@/types/blog";
export const publicFilter = (now = new Date()) => ({
  status: { $in: ["published", "scheduled"] },
  publishAt: { $lte: now, $ne: null },
});
export function serializePost(row: Record<string, unknown>): BlogPost {
  const iso = (v: unknown) =>
    v instanceof Date
      ? v.toISOString()
      : v
        ? new Date(String(v)).toISOString()
        : "";
  return rebrandDisplayContent({
    id: String(row._id),
    slug: String(row.slug),
    slugs: Array.isArray(row.slugs)
      ? row.slugs.map(String)
      : [String(row.slug)],
    title: String(row.title),
    summary: String(row.summary ?? ""),
    body: row.body as BlogNode,
    cover: String(row.cover ?? ""),
    coverAlt: String(row.coverAlt ?? ""),
    author: String(row.author ?? ""),
    authorBio: String(row.authorBio ?? ""),
    categoryId: String(row.categoryId ?? ""),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    status: row.status as BlogStatus,
    seoTitle: String(row.seoTitle ?? ""),
    seoDescription: String(row.seoDescription ?? ""),
    commentsEnabled: row.commentsEnabled === true,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    publishAt: iso(row.publishAt),
    commentCount: 0,
  });
}
export const getBlogSettings = cache(async (): Promise<BlogSettings> => {
  if (!process.env.MONGODB_URI) return defaultBlogSettings;
  await connectDB();
  const row = await SiteContentModel.findById("storefront").lean();
  return rebrandDisplayContent({
    ...defaultBlogSettings,
    ...row?.content.blog,
  });
});
export const getBlogCategories = cache(async (): Promise<BlogCategory[]> => {
  if (!process.env.MONGODB_URI) return [];
  await connectDB();
  return (await BlogCategoryModel.find().sort({ name: 1 }).lean()).map(
    (row) => ({
      id: String(row._id),
      name: String(row.name),
      slug: String(row.slug),
    }),
  );
});
async function legacyFallback(): Promise<BlogPost[]> {
  const content = await getSiteContent();
  // Legacy content has no dates or comment storage until explicitly migrated.
  return content.articles.map((a, i) => ({
    ...legacyPost(a, i, ""),
    commentsEnabled: false,
  }));
}
export const blogMigrated = cache(async () => {
  if (!process.env.MONGODB_URI) return false;
  await connectDB();
  const row = await SiteContentModel.findById("storefront").lean();
  return Boolean(row?.content.blogMigratedAt);
});
export async function withCounts(posts: BlogPost[]) {
  if (!posts.length || !process.env.MONGODB_URI) return posts;
  const counts = await BlogCommentModel.aggregate<{
    _id: string;
    count: number;
  }>([
    { $match: { postId: { $in: posts.map((p) => p.id) }, status: "approved" } },
    { $group: { _id: "$postId", count: { $sum: 1 } } },
  ]);
  return posts.map((p) => ({
    ...p,
    commentCount: counts.find((c) => c._id === p.id)?.count ?? 0,
  }));
}
export async function listPosts({
  q = "",
  category = "",
  tag = "",
  page = 1,
  limit = 12,
  admin = false,
  status = "",
} = {}) {
  page = Math.max(1, Math.min(10000, Math.floor(Number(page)) || 1));
  limit = Math.max(1, Math.min(48, Math.floor(Number(limit)) || 12));
  const search = normalizeSearch(q.slice(0, 150));
  if (!admin && !(await blogMigrated())) {
    let posts = (await legacyFallback()).filter(
      (p) => p.status === "published",
    );
    if (search)
      posts = posts.filter((p) =>
        normalizeSearch(`${p.title} ${p.summary}`).includes(search),
      );
    if (category || tag) posts = [];
    const total = posts.length;
    page = Math.min(page, Math.max(1, Math.ceil(total / limit)));
    return {
      posts: posts.slice((page - 1) * limit, page * limit),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }
  await connectDB();
  const filter: Record<string, unknown> = admin
    ? status
      ? status === "published"
        ? publicFilter()
        : status === "scheduled"
          ? { status, publishAt: { $gt: new Date() } }
          : { status }
      : { status: { $ne: "trash" } }
    : publicFilter();
  if (search)
    filter.searchText = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  if (category) filter.categoryId = category;
  if (tag) filter.tags = tag;
  const total = await BlogPostModel.countDocuments(filter);
  page = Math.min(page, Math.max(1, Math.ceil(total / limit)));
  const rows = await BlogPostModel.find(filter)
    .sort(admin ? { updatedAt: -1, _id: -1 } : { publishAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  return {
    posts: await withCounts(rows.map((row) => serializePost(row))),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}
export const findPost = cache(async (slug: string) => {
  if (!(await blogMigrated()))
    return (
      (await legacyFallback()).find(
        (p) => p.slug === slug && p.status === "published",
      ) ?? null
    );
  await connectDB();
  const row = await BlogPostModel.findOne({
    slugs: slug,
    ...publicFilter(),
  }).lean();
  return row ? (await withCounts([serializePost(row)]))[0] : null;
});

export async function productPosts(productId: string): Promise<BlogPost[]> {
  if (!/^[a-f\d]{24}$/i.test(productId) || !(await blogMigrated())) return [];
  // The editor permits product cards in nested lists, tables and blockquotes,
  // with a maximum document depth of 15. Match the card and ID on one node.
  const embeddedCards = Array.from({ length: 15 }, (_, depth) => ({
    [`body.${"content.".repeat(depth)}content`]: {
      $elemMatch: { type: "productCard", "attrs.productId": productId.toLowerCase() },
    },
  }));
  const rows = await BlogPostModel.find({
    ...publicFilter(),
    $or: [{ sourceProductId: productId }, ...embeddedCards],
  }).sort({ publishAt: -1, _id: -1 }).limit(3).lean();
  return rows.map((row) => serializePost(row));
}
export async function findAdminPost(id: string) {
  await connectDB();
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const row = await BlogPostModel.findById(id).lean();
  return row ? serializePost(row) : null;
}
export async function featuredPosts(settings: BlogSettings) {
  const latest = (await listPosts({ limit: settings.featuredLimit })).posts;
  if (!settings.featuredIds.length || !(await blogMigrated())) return latest;
  const rows = await BlogPostModel.find({
    _id: {
      $in: settings.featuredIds.filter((id) => /^[a-f\d]{24}$/i.test(id)),
    },
    ...publicFilter(),
  }).lean();
  const chosen = settings.featuredIds
    .map((id) => rows.find((r) => String(r._id) === id))
    .filter(Boolean)
    .map((row) => serializePost(row!));
  return withCounts(
    [
      ...chosen,
      ...latest.filter((p) => !chosen.some((c) => c.id === p.id)),
    ].slice(0, settings.featuredLimit),
  );
}
export async function popularPosts(limit: number) {
  if (!(await blogMigrated())) return (await listPosts({ limit })).posts;
  const rows = await BlogPostModel.aggregate([
    { $match: publicFilter() },
    {
      $lookup: {
        from: BlogCommentModel.collection.name,
        let: { postId: { $toString: "$_id" } },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$postId", "$$postId"] },
              status: "approved",
            },
          },
          { $count: "count" },
        ],
        as: "counts",
      },
    },
    {
      $addFields: {
        commentCount: { $ifNull: [{ $arrayElemAt: ["$counts.count", 0] }, 0] },
      },
    },
    { $sort: { commentCount: -1, publishAt: -1, _id: -1 } },
    { $limit: limit },
  ]);
  return rows.map((row) => ({
    ...serializePost(row),
    commentCount: Number(row.commentCount),
  }));
}
export async function relatedPosts(post: BlogPost, limit: number) {
  if (!(await blogMigrated()))
    return (await listPosts({ limit: limit + 1 })).posts
      .filter((p) => p.id !== post.id)
      .slice(0, limit);
  const rows = await BlogPostModel.aggregate([
    { $match: { ...publicFilter(), slug: { $ne: post.slug } } },
    {
      $addFields: {
        score: {
          $add: [
            {
              $cond: [
                {
                  $and: [
                    { $ne: ["$categoryId", ""] },
                    { $eq: ["$categoryId", post.categoryId] },
                  ],
                },
                2,
                0,
              ],
            },
            {
              $size: {
                $setIntersection: [{ $ifNull: ["$tags", []] }, post.tags],
              },
            },
          ],
        },
      },
    },
    { $sort: { score: -1, publishAt: -1, _id: -1 } },
    { $limit: limit },
  ]);
  return withCounts(rows.map((row) => serializePost(row)));
}
export async function adjacentPosts(post: BlogPost) {
  if (!(await blogMigrated())) return { previous: null, next: null };
  const filter = publicFilter();
  const [previous, next] = await Promise.all([
    BlogPostModel.findOne({
      ...filter,
      $or: [
        { publishAt: { $lt: new Date(post.publishAt) } },
        { publishAt: new Date(post.publishAt), _id: { $lt: post.id } },
      ],
    })
      .sort({ publishAt: -1, _id: -1 })
      .lean(),
    BlogPostModel.findOne({
      ...filter,
      $or: [
        { publishAt: { $gt: new Date(post.publishAt), $lte: new Date() } },
        { publishAt: new Date(post.publishAt), _id: { $gt: post.id } },
      ],
    })
      .sort({ publishAt: 1, _id: 1 })
      .lean(),
  ]);
  return {
    previous: previous ? serializePost(previous) : null,
    next: next ? serializePost(next) : null,
  };
}
export async function getComments(
  postId: string,
  page = 1,
): Promise<{ comments: BlogComment[]; total: number }> {
  if (!process.env.MONGODB_URI || postId.startsWith("legacy-"))
    return { comments: [], total: 0 };
  await connectDB();
  const filter = { postId, status: "approved" };
  const [rows, total] = await Promise.all([
    BlogCommentModel.find(filter)
      .select("postId name text reply createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * 20)
      .limit(20)
      .lean(),
    BlogCommentModel.countDocuments(filter),
  ]);
  return {
    comments: rows.map((row) => ({
      id: String(row._id),
      postId: String(row.postId),
      name: String(row.name),
      text: String(row.text),
      reply: String(row.reply ?? ""),
      createdAt: new Date(String(row.createdAt)).toISOString(),
    })),
    total,
  };
}
export { siteOrigin } from "@/lib/site-origin";
