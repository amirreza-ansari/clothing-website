import type { CatalogFilterMeta } from "./filter-config";
import type { Product } from "@/types/product";

export interface ProductsResponse {
  products: Product[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  filterMeta?: CatalogFilterMeta;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isProduct(value: unknown): value is Product {
  if (!isRecord(value) || !isRecord(value.specs)) return false;
  if (value.specs.attributes !== undefined && (!Array.isArray(value.specs.attributes)
    || !value.specs.attributes.every((item) => isRecord(item) && typeof item.label === "string" && typeof item.value === "string"))) return false;
  return ["_id", "name", "slug", "brand", "warranty"].every((key) => typeof value[key] === "string")
    && ["price", "finalPrice", "discountPercent", "stock", "rating"].every((key) => typeof value[key] === "number" && Number.isFinite(value[key]))
    && ["images", "badges", "colors"].every((key) => Array.isArray(value[key]) && value[key].every((item: unknown) => typeof item === "string"))
    && ["cpu", "gpu", "storage"].every((key) => typeof (value.specs as Record<string, unknown>)[key] === "string")
    && ["ram", "screenSize"].every((key) => typeof (value.specs as Record<string, unknown>)[key] === "number");
}

export function isProductList(value: unknown): value is Product[] {
  return Array.isArray(value) && value.every(isProduct);
}

export function isProductsResponse(value: unknown): value is ProductsResponse {
  return isRecord(value) && isProductList(value.products)
    && ["totalCount", "totalPages", "currentPage"].every((key) => Number.isSafeInteger(value[key]) && Number(value[key]) >= 0)
    && Number(value.currentPage) >= 1;
}
