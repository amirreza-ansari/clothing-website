import { AdminInputError, textField } from "@/lib/admin-validation";
import { brandMatchesCategory } from "@/lib/brand-utils";
import { MAX_PRODUCT_ATTRIBUTES, PRODUCT_BADGES } from "@/types/product";
import type { AdminCategoryOption } from "@/types/admin";
import type { Brand, BrandCategory } from "@/types/brand";
import type { ProductAiFields, ProductAiRequest, ProductAiResult } from "@/types/product-ai";

export interface ProductAiCatalog {
  categories: AdminCategoryOption[];
  brands: Brand[];
  brandCategories: BrandCategory[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseProductAiRequest(value: unknown): ProductAiRequest {
  if (!isRecord(value) || (value.mode !== "autofill" && value.mode !== "slug"))
    throw new AdminInputError("نوع درخواست معتبر نیست.");
  const description = textField(value.description, "توضیح محصول", 6000);
  if (value.productId !== undefined && (typeof value.productId !== "string" || !/^[a-f\d]{24}$/i.test(value.productId)))
    throw new AdminInputError("شناسه محصول معتبر نیست.");
  return { mode: value.mode, description, ...(value.productId ? { productId: value.productId as string } : {}) };
}

export function normalizeProductAiSlug(value: unknown): string {
  if (typeof value !== "string" || value.length > 200) throw new Error("invalid_output");
  const slug = value.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("invalid_output");
  return slug.slice(0, 100).replace(/-+$/, "");
}

/** Keep explicit price arithmetic out of the model, especially rial/Toman conversion. */
export function explicitTomanPrice(description: string): number | null {
  const normalized = description.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[,٬]/g, "").replace(/٫/g, ".");
  const matches = [...normalized.matchAll(/(?<![\d.a-z+-])(\d+(?:\.\d+)?)\s*(هزار|میلیون|میلیارد|thousand|million|billion)?\s*(تومان|تومن|ریال|tomans?\b|rials?\b)/gi)];
  if (matches.length !== 1) return null;
  // Compound written amounts need model/human interpretation, not a partial match.
  if (/(?:هزار|میلیون|میلیارد)\s*و\s*$/.test(normalized.slice(0, matches[0].index))) return null;
  const [, amount, scale = "", unit] = matches[0];
  const multiplier = /میلیارد|billion/i.test(scale) ? 1e9 : /میلیون|million/i.test(scale) ? 1e6 : /هزار|thousand/i.test(scale) ? 1e3 : 1;
  const price = Number(amount) * multiplier / (/ریال|rial/i.test(unit) ? 10 : 1);
  return Number.isSafeInteger(price) && price >= 0 ? price : null;
}

export function validateProductAiResult(raw: unknown, mode: ProductAiRequest["mode"], catalog: ProductAiCatalog): ProductAiResult {
  if (!isRecord(raw) || !isRecord(raw.fields)) throw new Error("invalid_output");
  const input = raw.fields;
  const fields: ProductAiFields = {};
  const warnings: string[] = [];
  if (input.slug != null) fields.slug = normalizeProductAiSlug(input.slug);
  if (mode === "slug") {
    if (!fields.slug) throw new Error("invalid_output");
    return { fields, warnings };
  }
  for (const key of ["name", "warranty", "cpu", "gpu", "storage"] as const) {
    const value = input[key];
    if (value == null || value === "") continue;
    if (typeof value !== "string" || value.trim().length > 300) throw new Error("invalid_output");
    if (value.trim()) fields[key] = value.trim();
  }
  const numbers = {
    fixedPrice: [Number.MAX_SAFE_INTEGER, true], foreignPrice: [Number.MAX_SAFE_INTEGER, false],
    markupPercent: [1000, false], discountPercent: [100, false], stock: [Number.MAX_SAFE_INTEGER, true],
    rating: [5, false], ram: [Number.MAX_SAFE_INTEGER, true], screenSize: [Number.MAX_SAFE_INTEGER, false],
  } as const;
  for (const key of Object.keys(numbers) as (keyof typeof numbers)[]) {
    const value = input[key];
    if (value == null || value === "") continue;
    const [max, integer] = numbers[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > max || (integer && !Number.isSafeInteger(value)))
      throw new Error("invalid_output");
    fields[key] = String(value);
  }
  if (input.pricingMode != null) {
    if (input.pricingMode !== "fixed" && input.pricingMode !== "dynamic") throw new Error("invalid_output");
    fields.pricingMode = input.pricingMode;
  }
  if (input.currency != null) {
    if (input.currency !== "USD" && input.currency !== "AED") throw new Error("invalid_output");
    fields.currency = input.currency;
  }
  if (fields.pricingMode === "dynamic" && !fields.currency) throw new Error("invalid_output");
  if (input.categoryId != null && input.categoryId !== "") {
    if (catalog.categories.some((c) => c.value === input.categoryId)) fields.categoryId = input.categoryId as string;
    else warnings.push("دسته‌بندی پیشنهادی در فروشگاه وجود ندارد؛ آن را انتخاب کنید.");
  }
  if (input.brand != null && input.brand !== "") {
    const brand = catalog.brands.find((b) => b.active && b.name === input.brand);
    if (brand && brandMatchesCategory(brand, fields.categoryId ?? "", catalog.brandCategories)) fields.brand = brand.name;
    else warnings.push("برند پیشنهادی برای این دسته‌بندی فعال نیست؛ برند را انتخاب یا ایجاد کنید.");
  }
  if (input.attributes != null) {
    if (!Array.isArray(input.attributes) || input.attributes.length > MAX_PRODUCT_ATTRIBUTES) throw new Error("invalid_output");
    const attributes = input.attributes.map((item) => {
      if (!isRecord(item)) throw new Error("invalid_output");
      if (mode === "import" && item.sourceIndex != null && (typeof item.sourceIndex !== "number"
        || !Number.isInteger(item.sourceIndex) || item.sourceIndex < 0 || item.sourceIndex >= MAX_PRODUCT_ATTRIBUTES)) throw new Error("invalid_output");
      return { label: textField(item.label, "نام ویژگی", 80), value: textField(item.value, "مقدار ویژگی", 300),
        ...(mode === "import" && typeof item.sourceIndex === "number" ? { sourceIndex: item.sourceIndex } : {}) };
    });
    if (attributes.length) fields.attributes = attributes;
  }
  if (input.badges != null) {
    if (!Array.isArray(input.badges) || input.badges.some((b) => !PRODUCT_BADGES.includes(b))) throw new Error("invalid_output");
    if (input.badges.length) fields.badges = [...new Set(input.badges)];
  }
  if (raw.warnings != null) {
    if (!Array.isArray(raw.warnings) || raw.warnings.length > 10) throw new Error("invalid_output");
    warnings.push(...raw.warnings.map((w) => textField(w, "یادداشت", 300)));
  }
  if (!Object.keys(fields).length) throw new Error("invalid_output");
  return { fields, warnings };
}
