import type { ProductBadge, ProductPricingCurrency, ProductPricingMode } from "./product";

/** Text/specification suggestions; image discovery uses a separate, grounded request. */
export interface ProductAiFields {
  name?: string;
  slug?: string;
  brand?: string;
  categoryId?: string;
  pricingMode?: ProductPricingMode;
  currency?: ProductPricingCurrency;
  fixedPrice?: string;
  foreignPrice?: string;
  markupPercent?: string;
  discountPercent?: string;
  stock?: string;
  rating?: string;
  warranty?: string;
  cpu?: string;
  gpu?: string;
  ram?: string;
  storage?: string;
  screenSize?: string;
  attributes?: { label: string; value: string; sourceIndex?: number }[];
  badges?: ProductBadge[];
}

export interface ProductAiResult {
  fields: ProductAiFields;
  warnings: string[];
}

export interface ProductAiRequest {
  mode: "autofill" | "slug" | "import";
  description: string;
  productId?: string;
}

export interface ProductAiImage {
  url: string;
  sourceUrl: string;
  title: string;
}

export interface ProductAiImageResult {
  images: ProductAiImage[];
  warnings: string[];
}

export interface ProductPageImportResult extends ProductAiResult {
  sourceUrl: string;
  images: string[];
}
