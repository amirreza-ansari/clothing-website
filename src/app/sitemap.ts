import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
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
  if (process.env.DEPLOYMENT_ENV !== "production") return [];
  await connectDB();
  const [products, categories] = await Promise.all([
    ProductModel.find({}).select("slug updatedAt").sort({ _id: 1 }).limit(20000).lean(),
    CategoryModel.find({}).select("slug updatedAt").sort({ _id: 1 }).limit(5000).lean(),
  ]);
  const catalog = [
    { url: `${base}/products` }, { url: `${base}/brands` },
    ...products.map(p => ({ url: `${base}/product/${encodeURIComponent(p.slug)}`, lastModified: p.updatedAt })),
    ...categories.map(c => ({ url: `${base}/category/${encodeURIComponent(c.slug)}`, lastModified: c.updatedAt })),
  ];
  if (!(await blogMigrated()))
    return [
      { url: base },
      ...catalog,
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
    .limit(24000)
    .lean();
  return [
    { url: base },
    ...catalog,
    { url: `${base}/blog` },
    ...posts.map((p) => ({
      url: `${base}/blog/${encodeURIComponent(String(p.slug))}`,
      lastModified: new Date(String(p.updatedAt)),
    })),
  ];
}
