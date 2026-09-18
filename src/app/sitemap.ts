import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { BlogPostModel } from "@/models/Blog";
import {
  blogMigrated,
  listPosts,
  publicFilter,
  siteOrigin,
} from "@/lib/blog/data";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin();
  if (!(await blogMigrated()))
    return [
      { url: base },
      { url: `${base}/blog` },
      ...(await listPosts({ limit: 48 })).posts.map((p) => ({
        url: `${base}/blog/${encodeURIComponent(p.slug)}`,
        lastModified: p.updatedAt || undefined,
      })),
    ];
  await connectDB();
  const posts = await BlogPostModel.find(publicFilter())
    .select("slug updatedAt")
    .sort({ _id: 1 })
    .limit(49000)
    .lean();
  return [
    { url: base },
    { url: `${base}/blog` },
    ...posts.map((p) => ({
      url: `${base}/blog/${encodeURIComponent(String(p.slug))}`,
      lastModified: new Date(String(p.updatedAt)),
    })),
  ];
}
