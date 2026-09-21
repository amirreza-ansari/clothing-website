import "server-only";
import { AdminInputError } from "@/lib/admin-validation";
import { isRecord, type ProductAiCatalog } from "@/lib/product-ai-contract";
import { generateProductFields } from "@/lib/product-ai";
import { extractProductPage } from "@/lib/product-page";
import { fetchProductImageSource } from "@/lib/product-image-fetch";
import { productImageSourceUrl } from "@/lib/product-image-url";
import type { ProductPageImportResult } from "@/types/product-ai";
import { MAX_PRODUCT_ATTRIBUTES } from "@/types/product";

export function parseProductPageRequest(raw: unknown) {
  const url = isRecord(raw) ? productImageSourceUrl(raw.url) : null;
  if (!url) throw new AdminInputError("نشانی کامل و امن صفحه محصول را با https وارد کنید.");
  if (isRecord(raw) && raw.productId !== undefined && (typeof raw.productId !== "string" || !/^[a-f\d]{24}$/i.test(raw.productId)))
    throw new AdminInputError("شناسه محصول معتبر نیست.");
  return { url, productId: isRecord(raw) && typeof raw.productId === "string" ? raw.productId : undefined };
}

export class ProductPageFailure extends Error {}

export async function importProductPage(url: string, catalog: ProductAiCatalog, dependencies = {
  download: fetchProductImageSource,
  generate: generateProductFields,
}): Promise<ProductPageImportResult> {
  let page;
  try {
    const downloaded = await dependencies.download(url, "page", 15000, true);
    page = extractProductPage(downloaded.body.toString("utf8"), downloaded.url);
  } catch {
    throw new ProductPageFailure("خواندن صفحه محصول ممکن نشد. ممکن است سایت دسترسی خودکار را بسته باشد یا اطلاعات با جاوااسکریپت نمایش داده شود؛ نشانی دیگری را امتحان کنید.");
  }
  const result = await dependencies.generate({ mode: "import", description: JSON.stringify({
    name: page.name, brand: page.brand, description: page.description,
    attributes: page.attributes.map((item, sourceIndex) => ({ ...item, sourceIndex })), text: page.text,
  }) }, catalog);
  // Only product identity/specifications may cross this boundary, regardless of model output.
  const fields: ProductPageImportResult["fields"] = {};
  for (const key of ["name", "slug", "brand", "categoryId", "warranty", "cpu", "gpu", "ram", "storage", "screenSize"] as const) {
    if (result.fields[key] !== undefined) fields[key] = result.fields[key];
  }
  if (!fields.name) throw new ProductPageFailure("اطلاعات کافی برای تشخیص محصول در این صفحه پیدا نشد؛ نشانی صفحه همان محصول را وارد کنید.");
  if (/[\u0600-\u06ff]/.test(page.name)) fields.name = page.name;
  // Source values never pass through model rewriting, even when labels need translation.
  const generated = result.fields.attributes ?? [];
  const attributes = page.attributes.map((row, sourceIndex) => {
    if (/[\u0600-\u06ff]/.test(row.label)) return row;
    const translated = generated.filter((item) => item.sourceIndex === sourceIndex);
    if (translated.length !== 1 || !/[\u0600-\u06ff]/.test(translated[0].label))
      throw new ProductPageFailure("ترجمه کامل نام ویژگی‌های محصول دریافت نشد؛ دوباره تلاش کنید یا مشخصات را دستی وارد کنید.");
    return { label: translated[0].label, value: row.value };
  });
  for (const item of generated) {
    if (item.sourceIndex === undefined && !attributes.some((row) => row.label === item.label))
      attributes.push({ label: item.label, value: item.value });
  }
  if (attributes.length) fields.attributes = attributes;
  const warnings = [...page.warnings, ...result.warnings];
  if (fields.attributes && fields.attributes.length > MAX_PRODUCT_ATTRIBUTES) {
    fields.attributes = fields.attributes.slice(0, MAX_PRODUCT_ATTRIBUTES);
    warnings.push("تعداد ویژگی‌ها از ظرفیت فرم بیشتر بود؛ تنها ۱۰۰ ویژگی اول وارد شد.");
  }
  if (!fields.attributes?.length && !fields.cpu && !fields.storage)
    warnings.push("مشخصات فنی کافی از صفحه دریافت نشد؛ ویژگی‌ها را دستی تکمیل کنید.");
  return { fields, images: page.images, sourceUrl: page.sourceUrl, warnings };
}
