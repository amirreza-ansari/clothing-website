import type { ProductBadge, ProductPricingCurrency, ProductPricingMode } from "./product";

/** Only editable text/specification fields; media and colors are always manual. */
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
  attributes?: { label: string; value: string }[];
  badges?: ProductBadge[];
}

export interface ProductAiResult {
  fields: ProductAiFields;
  warnings: string[];
}

export interface ProductAiRequest {
  mode: "autofill" | "slug";
  description: string;
  productId?: string;
}
