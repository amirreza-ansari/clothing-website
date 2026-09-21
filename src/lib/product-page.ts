import { load } from "cheerio";
import { isRecord } from "@/lib/product-ai-contract";
import { productImageSourceUrl } from "@/lib/product-image-url";
import { MAX_PRODUCT_ATTRIBUTES } from "@/types/product";

export const MAX_PRODUCT_IMPORT_IMAGES = 20;
export interface ProductPageData {
  sourceUrl: string;
  name: string;
  description: string;
  brand: string;
  attributes: { label: string; value: string }[];
  images: string[];
  text: string;
  warnings: string[];
}

/** Parse inert HTML only. Never execute a source page's scripts or follow its instructions. */
export function extractProductPage(html: string, sourceUrl: string): ProductPageData {
  const $ = load(html);
  const clean = (value: string) => value.replace(/\s+/g, " ").trim();
  const plain = (value: unknown) => typeof value === "string" ? clean(load(value).text()) : "";
  const warnings: string[] = [];
  const products: Record<string, unknown>[] = [];
  function visit(value: unknown, depth = 0) {
    if (depth > 10) return;
    if (Array.isArray(value)) { value.slice(0, 100).forEach((item) => visit(item, depth + 1)); return; }
    if (!isRecord(value)) return;
    const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
    if (types.some((type) => typeof type === "string" && /(?:^|[/#])Product$/.test(type))) products.push(value);
    // Do not collect products from recommendation lists, offers or reviews.
    for (const key of ["@graph", "mainEntity"]) visit(value[key], depth + 1);
  }
  $('script[type="application/ld+json"]').each((_, element) => {
    try { visit(JSON.parse($(element).text())); } catch { /* Malformed metadata is common. */ }
  });
  const samePage = (value: unknown) => {
    const url = productImageSourceUrl(value, sourceUrl);
    return url && new URL(url).origin + new URL(url).pathname === new URL(sourceUrl).origin + new URL(sourceUrl).pathname;
  };
  const heading = clean($("h1").first().text());
  const product = products.find((item) => productImageSourceUrl(item.url, sourceUrl) === sourceUrl || productImageSourceUrl(item["@id"], sourceUrl) === sourceUrl)
    ?? products.find((item) => plain(item.name) === heading)
    ?? products.find((item) => samePage(item.url) || samePage(item["@id"])) ?? products[0];
  if (products.length > 1) warnings.push("صفحه چند محصول دارد؛ مدل و مشخصات محصول انتخاب‌شده را بررسی کنید.");
  const name = (plain(product?.name) || heading || $('meta[property="og:title"]').attr("content") || "").slice(0, 300);
  const description = (plain(product?.description) || $('meta[name="description"]').attr("content") || "").slice(0, 8000);
  const brand = plain(isRecord(product?.brand) ? product.brand.name : product?.brand).slice(0, 100);

  // Remove unrelated recommendations before extracting visible specs and gallery images.
  $("script, style, noscript, template, nav, header, footer, aside, form, .related, .upsells, .cross-sells, [class*='recommend'], [id*='recommend'], [class*='related-products']").remove();
  const scope = $("main").first().length ? $("main").first() : $("body");
  // Keep nested values such as separate port lists from running together.
  scope.find("br").replaceWith("\n");
  scope.find("p, li, div, section, tr, dt, dd, h1, h2, h3").append("\n");
  const attributes: ProductPageData["attributes"] = [];
  const attributeKeys = new Set<string>();
  let truncated = false;
  function addAttribute(label: string, value: string) {
    label = clean(label); value = clean(value);
    if (!label || !value) return;
    const key = `${label}\0${value}`;
    if (attributeKeys.has(key)) return;
    attributeKeys.add(key);
    if (attributes.length >= MAX_PRODUCT_ATTRIBUTES) { truncated = true; return; }
    if (label.length > 80 || value.length > 300) truncated = true;
    attributes.push({ label: label.slice(0, 80), value: value.slice(0, 300) });
  }
  const properties = product?.additionalProperty;
  for (const item of Array.isArray(properties) ? properties : properties ? [properties] : []) {
    if (!isRecord(item)) continue;
    const value = typeof item.value === "number" ? String(item.value) : plain(item.value);
    addAttribute(plain(item.name), [value, plain(item.unitText)].filter(Boolean).join(" "));
  }
  scope.find("tr").each((_, element) => {
    const cells = $(element).children("th, td");
    if (cells.length === 2) addAttribute(cells.eq(0).text(), cells.eq(1).text());
  });
  scope.find("dt").each((_, element) => {
    addAttribute($(element).text(), $(element).next("dd").text());
  });
  scope.find('[itemprop="additionalProperty"]').each((_, element) => {
    const property = $(element);
    const label = property.find('[itemprop="name"]').first();
    const value = property.find('[itemprop="value"]').first();
    addAttribute(label.attr("content") || label.text(), value.attr("content") || value.text());
  });
  if (truncated) warnings.push("بخشی از ویژگی‌ها از ظرفیت فرم بیشتر بود و کوتاه شد؛ مشخصات منبع را بررسی کنید.");

  const images = new Set<string>();
  function addImage(value: unknown) {
    const url = productImageSourceUrl(value, sourceUrl);
    if (url && !/\.(?:svg|ico)(?:\?|$)/i.test(url)) images.add(url);
  }
  function imageValue(value: unknown, depth = 0) {
    if (depth > 5) return;
    if (typeof value === "string") addImage(value);
    else if (Array.isArray(value)) value.slice(0, 100).forEach((item) => imageValue(item, depth + 1));
    else if (isRecord(value)) addImage(value.contentUrl ?? value.url);
  }
  imageValue(product?.image);
  scope.find('[itemprop="image"], .woocommerce-product-gallery img, [class*="product-gallery"] img, [id*="product-gallery"] img, [class*="product__gallery"] img, [class*="product-images"] img, [class*="product-image"] img, [class*="product__image"] img').each((_, element) => {
    const image = $(element);
    const link = image.closest("a").attr("href");
    const srcset = image.attr("data-srcset") || image.attr("srcset");
    const largest = srcset?.split(",").map((item) => item.trim().split(/\s+/))
      .sort((a, b) => parseFloat(b[1] || "0") - parseFloat(a[1] || "0"))[0]?.[0];
    addImage(image.attr("data-large_image") || image.attr("data-zoom-image") || image.attr("content")
      || (link && /\.(?:jpe?g|png|webp|avif)(?:\?|$)/i.test(link) ? link : undefined)
      || largest || image.attr("data-src") || image.attr("src"));
  });
  if (!images.size) $('meta[property="og:image"], meta[property="og:image:secure_url"], meta[name="twitter:image"]').each((_, element) => addImage($(element).attr("content")));
  if (images.size > MAX_PRODUCT_IMPORT_IMAGES) warnings.push("تنها ۲۰ تصویر اول وارد می‌شود؛ تصاویر دیگر را دستی اضافه کنید.");
  if (!images.size) warnings.push("تصویر قابل دریافت در صفحه پیدا نشد؛ تصاویر را دستی اضافه کنید.");
  scope.find("[hidden], [aria-hidden='true']").remove();
  const text = scope.text().split("\n").map(clean).filter(Boolean).join("\n");
  if (text.length > 24000) warnings.push("متن صفحه طولانی بود؛ ویژگی‌های استخراج‌شده را با منبع تطبیق دهید.");
  if (!name || (!product && !heading)) throw new Error("not_product_page");
  return { sourceUrl, name, description, brand, attributes, images: [...images].slice(0, MAX_PRODUCT_IMPORT_IMAGES), text: text.slice(0, 24000), warnings };
}
