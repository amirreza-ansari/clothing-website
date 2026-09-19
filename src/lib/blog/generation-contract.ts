import { AdminInputError, safeLink, slugField } from "@/lib/admin-validation";
import { field, plainText, validatePost } from "./content";
import type { BlogNode } from "@/types/blog";
import type { BlogGenerationRequest } from "@/types/blog-generation";

export interface GenerationProduct {
  id: string;
  version: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  specs: { label: string; value: string }[];
  warranty: string;
  images: string[];
}
export function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function parseGenerationRequest(raw: unknown): BlogGenerationRequest {
  if (!record(raw)) throw new AdminInputError("درخواست ساخت مقاله معتبر نیست.");
  const productId = field(raw.productId, 24, true).toLowerCase();
  const productVersion = field(raw.productVersion, 40, true);
  const idempotencyKey = field(raw.idempotencyKey, 36, true).toLowerCase();
  if (!/^[a-f\d]{24}$/.test(productId) || !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(idempotencyKey)
    || !Number.isFinite(Date.parse(productVersion))) throw new AdminInputError("شناسه یا نسخه محصول معتبر نیست.");
  if (!Array.isArray(raw.sources) || raw.sources.length > 5) throw new AdminInputError("حداکثر پنج منبع وارد کنید.");
  const sources = raw.sources.map((source) => {
    if (!record(source)) throw new AdminInputError("منبع معتبر نیست.");
    const url = safeLink(field(source.url, 2000, true));
    if (!url.startsWith("https://")) throw new AdminInputError("منبع باید نشانی https داشته باشد.");
    return { title: field(source.title, 180, true), url, excerpt: field(source.excerpt, 10000, true) };
  });
  return { productId, productVersion, idempotencyKey, notes: field(raw.notes, 3000), sources };
}

export function validateGeneratedArticle(raw: unknown, product: GenerationProduct, request: BlogGenerationRequest, categories: { id: string; name: string }[]) {
  if (!record(raw)) throw new AdminInputError("پاسخ مدل ساختار معتبر ندارد.");
  const warnings = Array.isArray(raw.warnings) && raw.warnings.length <= 12
    ? raw.warnings.map((w) => field(w, 500, true)) : [];
  const productUrl = `/product/${encodeURIComponent(product.slug)}`;
  const links = new Set([productUrl, ...request.sources.map((s) => s.url)]);
  const images = new Set(product.images);
  const post = validatePost({
    ...raw, status: "draft", publishAt: "", author: "تحریریه لامرد لپ‌تاپ",
    authorBio: "", commentsEnabled: true,
    cover: product.images[0] ?? "", coverAlt: product.images.length ? field(raw.coverAlt, 250, true) : "",
  });
  if (post.categoryId && !categories.some((c) => c.id === post.categoryId)) throw new AdminInputError("دسته‌بندی تولیدشده معتبر نیست.");
  if (!post.summary || !post.seoTitle || !post.seoDescription || !post.tags.length || !/[\u0600-\u06ff]/.test(post.title))
    throw new AdminInputError("پاسخ مدل اطلاعات فارسی یا سئوی کامل ندارد.");
  if (!Array.isArray(raw.evidence) || raw.evidence.length > 40) throw new AdminInputError("شواهد مقاله معتبر نیست.");
  // Evidence must quote supplied text, never a URL the model merely remembers.
  for (const item of raw.evidence) {
    if (!record(item) || !Number.isInteger(item.source) || typeof item.quote !== "string" || !item.quote.trim()
      || !request.sources[Number(item.source)]?.excerpt.includes(item.quote)) throw new AdminInputError("شواهد مقاله با منابع ارائه‌شده مطابقت ندارد.");
  }
  let cards = 0, imageCount = 0, headings = 0, tables = 0;
  function visit(node: BlogNode) {
    if (node.type === "productCard") {
      if (node.attrs?.productId !== product.id || ++cards > 2) throw new AdminInputError("کارت محصول مقاله معتبر نیست.");
    }
    if (node.type === "image") {
      if (!images.has(String(node.attrs?.src)) || !node.attrs?.alt || !node.attrs?.title) throw new AdminInputError("تصویر مقاله باید از گالری محصول و دارای توضیح باشد.");
      imageCount++;
    }
    if (node.type === "heading") headings++;
    if (node.type === "table") tables++;
    for (const mark of node.marks ?? []) {
      if (mark.type === "link" && !links.has(String(mark.attrs?.href))) throw new AdminInputError("پیوندی خارج از منابع مجاز در مقاله وجود دارد.");
    }
    node.content?.forEach(visit);
  }
  visit(post.body);
  if (!cards || headings < 3 || (product.specs.length > 1 && !tables) || (images.size && !imageCount)
    || plainText(post.body).trim().split(/\s+/).length < 350) throw new AdminInputError("مقاله تولیدشده ناقص است؛ دوباره تلاش کنید.");
  // Add source links deterministically. The model cannot invent the bibliography.
  if (request.sources.length) {
    post.body.content!.push({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "منابع" }] }, {
      type: "bulletList", content: request.sources.map((s) => ({ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: s.title, marks: [{ type: "link", attrs: { href: s.url } }] }] }] })),
    });
  }
  return { post: validatePost(post), warnings };
}

export function generationSlug(base: string, draftId: string) {
  return slugField(`${slugField(base).slice(0, 85).replace(/-+$/, "")}-${draftId}`);
}
