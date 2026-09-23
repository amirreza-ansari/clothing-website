import "server-only";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
import { BlogPostModel } from "@/models/Blog";
import { getSiteContent } from "@/lib/site-content";
import { publicFilter } from "@/lib/blog/data";
import { absoluteUrl } from "@/lib/seo";
import { sitemapSlice, type SitemapEntry } from "@/lib/sitemap-xml";

export async function sitemapInventory() {
  await connectDB();
  const [content, categories, populated, products] = await Promise.all([
    getSiteContent(), CategoryModel.find().select("slug parentId updatedAt").lean(),
    ProductModel.distinct("categoryId"), ProductModel.countDocuments(),
  ]);
  const byId = new Map(categories.map(c => [String(c._id), c]));
  const eligible = new Set<string>();
  // Parent categories list descendants, so include parents with populated children.
  for (const id of populated) {
    let next: string | undefined = String(id);
    const seen = new Set<string>();
    while (next && !seen.has(next)) {
      seen.add(next); eligible.add(next);
      const parent: unknown = byId.get(next)?.parentId;
      next = parent ? String(parent) : undefined;
    }
  }
  const core: SitemapEntry[] = ["/", "/brands", "/support", "/blog", ...(products ? ["/products"] : [])].map(path => ({ url: absoluteUrl(path) }));
  core.push(...categories.filter(c => eligible.has(String(c._id))).map(c => ({ url: absoluteUrl(`/category/${encodeURIComponent(c.slug)}`), lastModified: c.updatedAt })));
  const reserved = new Set(["admin", "api", "account", "checkout", "cart", "login", "signup", "favorites", "products", "product", "category", "brands", "blog", "support", "deals"]);
  core.push(...content.pages.filter(p => p.published && !reserved.has(p.slug)).map(p => ({ url: absoluteUrl(`/${encodeURIComponent(p.slug)}`) })));
  const filter = publicFilter();
  const migrated = Boolean(content.blogMigratedAt);
  if (!migrated) core.push(...content.articles.filter(p => p.published).map(p => ({ url: absoluteUrl(`/blog/${encodeURIComponent(p.slug)}`) })));
  const posts = migrated ? await BlogPostModel.countDocuments(filter) : 0;
  const uniqueCore = [...new Map(core.map(entry => [entry.url, entry])).values()];
  return { core: uniqueCore, products, posts, filter, total: uniqueCore.length + products + posts };
}

export async function sitemapPage(inventory: Awaited<ReturnType<typeof sitemapInventory>>, page: number) {
  const { core, products, posts, filter } = inventory;
  const coreSlice = sitemapSlice(0, core.length, page);
  const productSlice = sitemapSlice(core.length, products, page);
  const postSlice = sitemapSlice(core.length + products, posts, page);
  const [productRows, postRows] = await Promise.all([
    productSlice.limit ? ProductModel.find().select("slug updatedAt").sort({ _id: 1 }).skip(productSlice.skip).limit(productSlice.limit).lean() : [],
    postSlice.limit ? BlogPostModel.find(filter).select("slug updatedAt").sort({ _id: 1 }).skip(postSlice.skip).limit(postSlice.limit).lean() : [],
  ]);
  return [
    ...core.slice(coreSlice.skip, coreSlice.skip + coreSlice.limit),
    ...productRows.map(p => ({ url: absoluteUrl(`/product/${encodeURIComponent(p.slug)}`), lastModified: p.updatedAt })),
    ...postRows.map(p => ({ url: absoluteUrl(`/blog/${encodeURIComponent(p.slug)}`), lastModified: p.updatedAt })),
  ];
}
