import "server-only";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { CategoryModel } from "@/models/Category";
import { BlogPostModel } from "@/models/Blog";
import { getSiteContent } from "@/lib/site-content";
import { getBrands } from "@/lib/brands";
import { publicFilter } from "@/lib/blog/data";
import { absoluteUrl } from "@/lib/seo";
import { availableStockExpression } from "@/lib/payment-lifecycle";
import { brandKey } from "@/lib/brand-utils";
import { brandPath, productPath } from "@/lib/urls";
import { sitemapSlice, type SitemapEntry } from "@/lib/sitemap-xml";

/** Preserve stored slugs: changing them here creates URLs the router cannot resolve. */
export function sitemapSlug(value: unknown): string | null {
  return typeof value === "string" && /[\p{L}\p{N}]/u.test(value) ? value : null;
}
const validSlugQuery = { slug: { $type: "string" as const, $regex: /[\p{L}\p{N}]/u } };
function slugUrl(prefix: string, value: unknown): string | null {
  const slug = sitemapSlug(value);
  return slug === null ? null : absoluteUrl(prefix === "/product" ? productPath(slug) : `${prefix}/${encodeURIComponent(slug)}`);
}

export async function sitemapInventory() {
  await connectDB();
  const [content, categories, populated, products, brands, populatedBrands, deals] = await Promise.all([
    getSiteContent(), CategoryModel.find().select("slug parentId updatedAt").lean(),
    ProductModel.distinct("categoryId"), ProductModel.countDocuments(validSlugQuery), getBrands(), ProductModel.distinct("brand", validSlugQuery),
    ProductModel.exists({ ...validSlugQuery, discountPercent: { $gt: 0 }, $expr: { $gt: [availableStockExpression, 0] } }),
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
  const core: SitemapEntry[] = ["/", "/brands", ...(deals ? ["/deals"] : []), "/support", "/blog", ...(products ? ["/products"] : [])].map(path => ({ url: absoluteUrl(path) }));
  const brandKeys = new Set(populatedBrands.map(brandKey));
  core.push(...brands.filter(brand => brand.active && brandKeys.has(brandKey(brand.name))).flatMap(brand => [{ url: absoluteUrl(brandPath(brand.name)) }]));
  core.push(...categories.filter(c => eligible.has(String(c._id))).flatMap(c => {
    const url = slugUrl("/category", c.slug);
    return url ? [{ url, lastModified: c.updatedAt }] : [];
  }));
  const reserved = new Set(["admin", "api", "account", "checkout", "cart", "login", "signup", "favorites", "products", "product", "category", "brand", "brands", "blog", "support", "deals"]);
  core.push(...content.pages.flatMap(p => {
    const slug = sitemapSlug(p.slug);
    return p.published && slug && !reserved.has(slug) ? [{ url: absoluteUrl(`/${encodeURIComponent(slug)}`) }] : [];
  }));
  const filter = publicFilter();
  const migrated = Boolean(content.blogMigratedAt);
  if (!migrated) core.push(...content.articles.flatMap(p => {
    const url = p.published ? slugUrl("/blog", p.slug) : null;
    return url ? [{ url }] : [];
  }));
  const posts = migrated ? await BlogPostModel.countDocuments({ ...filter, ...validSlugQuery }) : 0;
  const uniqueCore = [...new Map(core.map(entry => [entry.url, entry])).values()];
  return { core: uniqueCore, products, posts, filter, total: uniqueCore.length + products + posts };
}

export async function sitemapPage(inventory: Awaited<ReturnType<typeof sitemapInventory>>, page: number) {
  const { core, products, posts, filter } = inventory;
  const coreSlice = sitemapSlice(0, core.length, page);
  const productSlice = sitemapSlice(core.length, products, page);
  const postSlice = sitemapSlice(core.length + products, posts, page);
  const [productRows, postRows] = await Promise.all([
    productSlice.limit ? ProductModel.find(validSlugQuery).select("slug updatedAt").sort({ _id: 1 }).skip(productSlice.skip).limit(productSlice.limit).lean() : [],
    postSlice.limit ? BlogPostModel.find({ ...filter, ...validSlugQuery }).select("slug updatedAt").sort({ _id: 1 }).skip(postSlice.skip).limit(postSlice.limit).lean() : [],
  ]);
  return [
    ...core.slice(coreSlice.skip, coreSlice.skip + coreSlice.limit),
    ...productRows.flatMap(p => {
      const url = slugUrl("/product", p.slug);
      return url ? [{ url, lastModified: p.updatedAt }] : [];
    }),
    ...postRows.flatMap(p => {
      const url = slugUrl("/blog", p.slug);
      return url ? [{ url, lastModified: p.updatedAt }] : [];
    }),
  ];
}
