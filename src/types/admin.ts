import type {
  ProductBadge,
  ProductBrand,
  ProductPricingCurrency,
  ProductPricingMode,
  ProductSpecs,
} from "./product";

export interface AdminCategoryOption {
  value: string;
  label: string;
  depth: number;
}

export interface AdminProductListItem {
  _id: string;
  name: string;
  slug: string;
  brand: ProductBrand;
  categoryName: string;
  image?: string;
  reservedStock?: number;
  price: number;
  finalPrice: number;
  stock: number;
  discountPercent: number;
  pricingMode: ProductPricingMode;
  currency: ProductPricingCurrency | null;
  foreignPrice: number;
  markupPercent: number;
  fxRate: number | null;
  fxUpdatedAt: string | null;
  updatedAt: string;
}

export interface AdminProductFormInitial {
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  _id?: string;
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
}

export interface AdminPricingStatus {
  rates: {
    USD: number | null;
    AED: number | null;
  };
  fetchedAt: string | null;
  fromCache: boolean;
  dynamicProductCount: number;
}
