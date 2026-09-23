import "server-only";

import { Types } from "mongoose";
import { getCurrencyRates } from "@/lib/services/nerkh-api";
import { calculateDynamicPrice, serializePricing } from "@/lib/pricing";
import { roundProductPrice } from "@/lib/price-rounding";
import { MAX_PRODUCT_ATTRIBUTES, PRODUCT_BADGES } from "@/types/product";
import { getSpecAttributes } from "@/lib/product-specs";
import type {
  ProductBadge,
  ProductBrand,
  ProductPricing,
  ProductPricingCurrency,
  ProductPricingMode,
  ProductSpecs,
} from "@/types/product";

export type AdminProductInput = {
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  name: string;
  slug: string;
  brand: ProductBrand;
  categoryId: string;
  pricingMode: ProductPricingMode;
  fixedPrice: number;
  roundingZeros: number;
  currency: ProductPricingCurrency | null;
  foreignPrice: number;
  markupPercent: number;
  discountPercent: number;
  stock: number;
  images: string[];
  colors: string[];
  specs: ProductSpecs;
  warranty: string;
  badges: ProductBadge[];
  rating: number;
};

export interface AdminProduct extends Omit<AdminProductInput, "categoryId" | "fixedPrice"> {
  _id: string;
  price: number;
  categoryId: string;
  pricing: ProductPricing;
  createdAt: string;
  updatedAt: string;
}

class ProductInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductInputError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string") throw new ProductInputError(`${field} الزامی است.`);
  const normalized = value.trim();
  if (!normalized) throw new ProductInputError(`${field} الزامی است.`);
  return normalized;
}

function numberInRange(
  value: unknown,
  field: string,
  { min = 0, max = Number.POSITIVE_INFINITY, integer = false } = {},
): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new ProductInputError(`${field} معتبر نیست.`);
  }
  if (integer && !Number.isInteger(parsed)) {
    throw new ProductInputError(`${field} باید عدد صحیح باشد.`);
  }
  return parsed;
}

function toStringArray(value: unknown, field: string): string[] {
  if (Array.isArray(value)) {
    return [...new Set(value.map(String).map((item) => item.trim()).filter(Boolean))];
  }
  if (typeof value === "string") {
    return [...new Set(
      value
        .split(/\r?\n|,/)
        .map((item) => item.trim())
        .filter(Boolean),
    )];
  }
  if (value == null) return [];
  throw new ProductInputError(`${field} باید متنی یا آرایه باشد.`);
}

function parseBadges(value: unknown): ProductBadge[] {
  return toStringArray(value, "نشان محصول")
    .filter((badge): badge is ProductBadge =>
      (PRODUCT_BADGES as readonly string[]).includes(badge),
    );
}

function parseBrand(value: unknown): ProductBrand {
  const brand = requiredString(value, "برند");
  if (brand.length > 100) {
    throw new ProductInputError("برند انتخاب شده معتبر نیست.");
  }
  return brand as ProductBrand;
}

function parsePricingMode(value: unknown): ProductPricingMode {
  return value === "dynamic" ? "dynamic" : "fixed";
}

function parseCurrency(value: unknown): ProductPricingCurrency | null {
  if (value === "USD" || value === "AED") return value;
  return null;
}

function parseSpecs(value: unknown): ProductSpecs {
  if (!isRecord(value)) throw new ProductInputError("مشخصات فنی محصول کامل نیست.");

  if (value.attributes != null && (!Array.isArray(value.attributes) || value.attributes.length > MAX_PRODUCT_ATTRIBUTES)) {
    throw new ProductInputError(`حداکثر ${MAX_PRODUCT_ATTRIBUTES.toLocaleString("fa-IR")} ویژگی برای محصول وارد کنید.`);
  }
  const attributes = (value.attributes as unknown[] | undefined ?? []).map((item) => {
    if (!isRecord(item)) throw new ProductInputError("ویژگی محصول معتبر نیست.");
    const label = requiredString(item.label, "نام ویژگی");
    const content = requiredString(item.value, "مقدار ویژگی");
    if (label.length > 80 || content.length > 300) throw new ProductInputError("متن ویژگی بیش از حد طولانی است.");
    return { label, value: content };
  });
  const textSpec = (input: unknown, field: string) => attributes.length
    ? (typeof input === "string" ? input.trim() : "")
    : requiredString(input, field);

  return {
    ...(attributes.length ? { attributes } : {}),
    cpu: textSpec(value.cpu, "پردازنده"),
    gpu: textSpec(value.gpu, "کارت گرافیک"),
    ram: numberInRange(value.ram ?? 0, "حافظه رم", { integer: true }),
    storage: textSpec(value.storage, "حافظه داخلی"),
    screenSize: numberInRange(value.screenSize ?? 0, "اندازه صفحه نمایش"),
  };
}

function optionalText(value: unknown, max: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim().length > max) throw new ProductInputError("متن معرفی یا سئو معتبر نیست یا بیش از حد طولانی است.");
  return value.trim();
}

export function parseAdminProductInput(value: unknown): AdminProductInput {
  if (!isRecord(value)) throw new ProductInputError("اطلاعات محصول نامعتبر است.");

  const pricingMode = parsePricingMode(value.pricingMode);
  const currency = pricingMode === "dynamic" ? parseCurrency(value.currency) : null;

  if (pricingMode === "dynamic" && !currency) {
    throw new ProductInputError("برای قیمت پویا باید ارز مبنا انتخاب شود.");
  }

  const categoryId = requiredString(value.categoryId, "دسته‌بندی");
  if (!Types.ObjectId.isValid(categoryId)) {
    throw new ProductInputError("دسته‌بندی انتخاب شده معتبر نیست.");
  }

  return {
    description: optionalText(value.description, 12000),
    seoTitle: optionalText(value.seoTitle, 160),
    seoDescription: optionalText(value.seoDescription, 320),
    name: requiredString(value.name, "نام محصول"),
    slug: requiredString(value.slug, "اسلاگ").toLowerCase(),
    brand: parseBrand(value.brand),
    categoryId,
    pricingMode,
    roundingZeros: numberInRange(value.roundingZeros ?? 0, "تعداد صفرهای گرد کردن قیمت", {
      min: 0, max: 5, integer: true,
    }),
    fixedPrice:
      pricingMode === "fixed"
        ? numberInRange(value.fixedPrice, "قیمت ثابت")
        : 0,
    currency,
    foreignPrice:
      pricingMode === "dynamic"
        ? numberInRange(value.foreignPrice, "قیمت ارزی")
        : 0,
    markupPercent:
      pricingMode === "dynamic"
        ? numberInRange(value.markupPercent, "درصد سود", { min: 0, max: 1000 })
        : 0,
    discountPercent: numberInRange(value.discountPercent, "درصد تخفیف", {
      min: 0,
      max: 100,
    }),
    stock: numberInRange(value.stock, "موجودی", { integer: true }),
    images: toStringArray(value.images, "تصاویر"),
    colors: toStringArray(value.colors, "رنگ‌ها"),
    specs: parseSpecs(value.specs),
    warranty: requiredString(value.warranty, "گارانتی"),
    badges: parseBadges(value.badges),
    rating: numberInRange(value.rating, "امتیاز", { min: 0, max: 5 }),
  };
}

export async function resolveProductPrice(
  input: AdminProductInput,
): Promise<{ price: number; pricing: ProductPricing }> {
  if (input.pricingMode === "fixed") {
    return {
      price: roundProductPrice(input.fixedPrice, input.roundingZeros),
      pricing: {
        mode: "fixed",
        currency: null,
        foreignPrice: 0,
        markupPercent: 0,
        roundingZeros: input.roundingZeros,
        fxRate: null,
        fxUpdatedAt: null,
      },
    };
  }

  const { rates, fetchedAt } = await getCurrencyRates();
  const rate = input.currency ? rates[input.currency] : undefined;

  if (!rate) {
    throw new Error(`نرخ لحظه‌ای ${input.currency ?? "ارز"} در دسترس نیست.`);
  }

  return {
    price: calculateDynamicPrice(input.foreignPrice, rate, input.markupPercent, input.roundingZeros),
    pricing: {
      mode: "dynamic",
      currency: input.currency,
      foreignPrice: input.foreignPrice,
      markupPercent: input.markupPercent,
      roundingZeros: input.roundingZeros,
      fxRate: rate,
      fxUpdatedAt: fetchedAt.toISOString(),
    },
  };
}

export function serializeAdminProduct(product: {
  _id: Types.ObjectId | string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  name: string;
  slug: string;
  brand: ProductBrand;
  price: number;
  discountPercent: number;
  stock: number;
  images: string[];
  colors: string[];
  categoryId: Types.ObjectId | string;
  specs: Omit<ProductSpecs, "attributes"> & { attributes?: ProductSpecs["attributes"] | null };
  warranty: string;
  badges: ProductBadge[];
  rating: number;
  pricing?: Record<string, unknown> | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): AdminProduct {
  return {
    _id: String(product._id),
    description: product.description ?? "",
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    categoryId: String(product.categoryId),
    price: product.price,
    pricingMode: product.pricing?.mode === "dynamic" ? "dynamic" : "fixed",
    currency:
      product.pricing?.currency === "USD" || product.pricing?.currency === "AED"
        ? product.pricing.currency
        : null,
    foreignPrice: Number(product.pricing?.foreignPrice ?? 0),
    markupPercent: Number(product.pricing?.markupPercent ?? 0),
    roundingZeros: serializePricing(product.pricing).roundingZeros,
    discountPercent: product.discountPercent,
    stock: product.stock,
    images: product.images ?? [],
    colors: product.colors ?? [],
    specs: {
      cpu: product.specs.cpu,
      gpu: product.specs.gpu,
      ram: product.specs.ram,
      storage: product.specs.storage,
      screenSize: product.specs.screenSize,
      attributes: getSpecAttributes(product.specs),
    },
    warranty: product.warranty,
    badges: product.badges ?? [],
    rating: product.rating,
    pricing: serializePricing(product.pricing),
    createdAt:
      product.createdAt instanceof Date
        ? product.createdAt.toISOString()
        : String(product.createdAt),
    updatedAt:
      product.updatedAt instanceof Date
        ? product.updatedAt.toISOString()
        : String(product.updatedAt),
  };
}

export { ProductInputError };
