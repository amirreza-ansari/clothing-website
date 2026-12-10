import { availableStockExpression } from "@/lib/payment-lifecycle";
import "server-only";
import { soldProductIds } from "./sales";
import type { QueryFilter, Types } from "mongoose";
import { connectDB } from "@/lib/db";

import { CategoryModel } from "@/models/Category";
import { ProductModel, type ProductDocument } from "@/models/Product";

import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { serializeProduct } from "@/lib/catalog/serialize";
import { getCurrentFavoriteProductIds } from "@/lib/favorites";
import { CATALOG_SPEC_EXPRESSION, discoverCatalogFilters } from "./facets";
import { parsePropertySelections } from "./filter-config";
import { productSearchConditions } from "./search";


const DEFAULT_LIMIT = 16;
const MAX_LIMIT = 100;

type SortOption = "popular" | "cheapest" | "expensive" | "discount" | "newest";

type ProductFilters = {
  q: string;
  categoryIds: Types.ObjectId[] | null;
  section: string | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  cpu: string[];
  ram: number[];
  gpu: string[];
  screenSizes: string[];
  inStock: boolean | null;
  colors: string[];
  properties: ReturnType<typeof parsePropertySelections>;
  sort: SortOption;
  page: number;
  limit: number;
};

type SearchFilters = Omit<ProductFilters, "categoryIds"> & {
  categorySlug: string | null;
};

const CPU_PATTERNS: Record<string, RegExp> = {
  ultra: /core ultra/i,
  ryzen: /ryzen/i,
  "m-series": /apple m/i,
  "core-i": /core i/i,
};

const GPU_PATTERNS: Record<string, RegExp> = {
  "rtx-40": /rtx 40/i,
  "rtx-30": /rtx 30/i,
  "rtx-20": /rtx 20/i,
  integrated: /(^|\s)(integrated|intel|apple|radeon graphics)/i,
};

const SORT_STAGES: Record<SortOption, Record<string, 1 | -1>> = {
  popular: { rating: -1, _id: 1 },
  cheapest: { finalPrice: 1, _id: 1 },
  expensive: { finalPrice: -1, _id: 1 },
  discount: { discountPercent: -1, finalPrice: 1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

export const FINAL_PRICE_EXPRESSION = {
  // Match Math.round's halfway-up rule; MongoDB $round uses halfway-to-even.
  $let: {
    vars: { increment: { $pow: [10, { $ifNull: ["$pricing.roundingZeros", 0] }] } },
    in: {
      $multiply: [
        { $floor: { $add: [
          { $divide: [
            { $multiply: ["$price", { $subtract: [1, { $divide: [{ $ifNull: ["$discountPercent", 0] }, 100] }] }] },
            "$$increment",
          ] },
          0.5,
        ] } },
        "$$increment",
      ],
    },
  },
};

function parseCsv(param: string | null, normalize = true): string[] {
  if (!param) return [];

  return [...new Set(
    param
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .map((value) => (normalize ? value.toLowerCase() : value)),
  )];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseOptionalNumber(param: string | null): number | null {
  if (!param) return null;
  const value = Number(param);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

function parsePositiveInt(param: string | null, fallback: number): number {
  if (!param) return fallback;
  const value = Number(param);
  return Number.isSafeInteger(value) && value > 0 && value <= 1_000_000 ? value : fallback;
}

function parseOptionalBoolean(param: string | null): boolean | null {
  if (param === "true") return true;
  if (param === "false") return false;
  return null;
}

function parseSort(param: string | null): SortOption {
  if (param === "cheapest" || param === "expensive" || param === "discount" || param === "newest") {
    return param;
  }
  return "popular";
}

function parseSearchParams(searchParams: URLSearchParams): SearchFilters {
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const limit = Math.min(parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT), MAX_LIMIT);

  return {
    q: (searchParams.get("q") ?? "").slice(0, 120),
    categorySlug: searchParams.get("category")?.trim().toLowerCase() || null,
    brands: parseCsv(searchParams.get("brands")),
    minPrice: parseOptionalNumber(searchParams.get("minPrice")),
    maxPrice: parseOptionalNumber(searchParams.get("maxPrice")),
    cpu: parseCsv(searchParams.get("cpu")),
    ram: parseCsv(searchParams.get("ram")).map(Number).filter(
      (value) => Number.isSafeInteger(value) && value > 0 && value <= 1_000_000,
    ),
    gpu: parseCsv(searchParams.get("gpu")),
    screenSizes: parseCsv(searchParams.get("screenSize")),
    inStock: parseOptionalBoolean(searchParams.get("inStock")),
    section: searchParams.get("section"),
    colors: parseCsv(searchParams.get("colors")),
    properties: parsePropertySelections(searchParams),
    sort: parseSort(searchParams.get("sort")),
    page,
    limit,
  };
}

export async function resolveCategoryIds(slug: string | null): Promise<Types.ObjectId[] | null> {
  if (!slug) return null;

  const root = await CategoryModel.findOne({ slug }).select("_id").lean();
  if (!root) return [];

  const categoryIds = [root._id];
  let frontier = [root._id];

  while (frontier.length > 0) {
    const children = await CategoryModel.find({ parentId: { $in: frontier } })
      .select("_id")
      .lean();
    if (children.length === 0) break;

    const seen = new Set(categoryIds.map(String));
    const childIds = children.map((child) => child._id).filter((id) => !seen.has(String(id)));
    categoryIds.push(...childIds);
    frontier = childIds;
  }

  return categoryIds;
}

function buildProductQuery(
  filters: ProductFilters,
  { excludeBrands = false } = {},
): QueryFilter<ProductDocument> {
  const conditions: QueryFilter<ProductDocument>[] = [...productSearchConditions(filters.q)];
  if (filters.section === "deals") conditions.push({ discountPercent: { $gt: 0 }, $expr: { $gt: [availableStockExpression, 0] } });
  else if (filters.section === "popular" || filters.section === "bestsellers") conditions.push({ $expr: { $gt: [availableStockExpression, 0] } });

  if (filters.categoryIds) {
    conditions.push({ categoryId: { $in: filters.categoryIds } });
  }

  if (!excludeBrands && filters.brands.length > 0) {
    conditions.push({
      $or: filters.brands.map((brand) => ({
        brand: new RegExp(`^${escapeRegex(brand)}$`, "i"),
      })),
    } as QueryFilter<ProductDocument>);
  }

  const cpuPatterns = filters.cpu
    .map((value) => CPU_PATTERNS[value])
    .filter((pattern): pattern is RegExp => Boolean(pattern));
  if (cpuPatterns.length > 0) {
    conditions.push({
      $or: cpuPatterns.map((pattern) => ({
        "specs.cpu": { $regex: pattern },
      })),
    } as QueryFilter<ProductDocument>);
  }

  const gpuPatterns = filters.gpu
    .map((value) => GPU_PATTERNS[value])
    .filter((pattern): pattern is RegExp => Boolean(pattern));
  if (gpuPatterns.length > 0) {
    conditions.push({
      $or: gpuPatterns.map((pattern) => ({
        "specs.gpu": { $regex: pattern },
      })),
    } as QueryFilter<ProductDocument>);
  }

  if (filters.ram.length > 0) {
    conditions.push({ "specs.ram": { $in: filters.ram } });
  }

  const screenConditions: QueryFilter<ProductDocument>[] = [];
  if (filters.screenSizes.includes("up-to-13")) {
    screenConditions.push({ "specs.screenSize": { $lte: 13 } });
  }
  if (filters.screenSizes.includes("13-15.6")) {
    screenConditions.push({ "specs.screenSize": { $gt: 13, $lte: 15.6 } });
  }
  if (filters.screenSizes.includes("above-16.9")) {
    screenConditions.push({ "specs.screenSize": { $gt: 16.9 } });
  }
  if (screenConditions.length > 0) {
    conditions.push({ $or: screenConditions } as QueryFilter<ProductDocument>);
  }

  if (filters.inStock !== null) {
    conditions.push({
      $expr: filters.inStock ? { $gt: [availableStockExpression, 0] } : { $lte: [availableStockExpression, 0] },
    });
  }

  if (filters.colors.length > 0) {
    conditions.push({ colors: { $in: filters.colors.map((color) => new RegExp(`^${escapeRegex(color)}$`, "i")) } });
  }

  for (const property of filters.properties) {
    conditions.push({ catalogSpecs: { $elemMatch: { key: property.key, value: { $in: property.values } } } } as QueryFilter<ProductDocument>);
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

function buildPriceMatch(filters: ProductFilters): Record<string, unknown> {
  const match: Record<string, unknown> = {};
  const finalPriceCondition: Record<string, number> = {};

  if (filters.minPrice !== null) {
    finalPriceCondition.$gte = filters.minPrice;
  }
  if (filters.maxPrice !== null) {
    finalPriceCondition.$lte = filters.maxPrice;
  }
  if (Object.keys(finalPriceCondition).length > 0) {
    match.finalPrice = finalPriceCondition;
  }

  return match;
}

export async function listProducts(searchParams: URLSearchParams) {
  await connectDB();
  await ensureFreshDynamicProductPrices();

  const favoriteProductIds = await getCurrentFavoriteProductIds();
  const { categorySlug, ...parsedFilters } = parseSearchParams(searchParams);
  const filters: ProductFilters = {
    ...parsedFilters,
    categoryIds: await resolveCategoryIds(categorySlug),
  };

  const productQuery = buildProductQuery(filters);
  const priceMatch = buildPriceMatch(filters);
  const skip = (filters.page - 1) * filters.limit;
  const ranks = filters.section === "bestsellers" ? await soldProductIds() : null;
  const salesOrder = ranks && filters.sort === "popular";
  const sort: Record<string, 1 | -1> = salesOrder ? { salesRank: 1 } : SORT_STAGES[filters.sort];

  const settings = categorySlug ? (await CategoryModel.findOne({ slug: categorySlug }).select("filterSettings").lean())?.filterSettings : undefined;
  // Keep options stable while narrowing results, including when a selection has no matches.
  const baseScope = buildProductQuery({ ...filters, brands: [], cpu: [], ram: [], gpu: [], screenSizes: [], colors: [], properties: [], inStock: null });
  const scopeQuery = ranks ? { $and: [baseScope, { _id: { $in: ranks } }] } : baseScope;
  const propertyStage = filters.properties.length ? [{ $addFields: { catalogSpecs: CATALOG_SPEC_EXPRESSION } }] : [];
  const [products, countResult, filterMeta] = await Promise.all([
    ProductModel.aggregate<ProductDocument>([
      { $match: scopeQuery },
      ...propertyStage,
      { $match: productQuery },
      { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
      { $match: priceMatch },
      ...(salesOrder ? [{ $addFields: { salesRank: { $indexOfArray: [ranks, "$_id"] } } }] : []),
      { $sort: sort },
      { $skip: skip },
      { $limit: filters.limit },
    ]),
    ProductModel.aggregate<{ totalCount: number }>([
      { $match: scopeQuery },
      ...propertyStage,
      { $match: productQuery },
      { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
      { $match: priceMatch },
      { $count: "totalCount" },
    ]),
    discoverCatalogFilters(scopeQuery, FINAL_PRICE_EXPRESSION, settings),
  ]);

  const totalCount = countResult[0]?.totalCount ?? 0;

  return {
    products: products.map((product) =>
      serializeProduct(product as unknown as Record<string, unknown>, favoriteProductIds),
    ),
    totalCount,
    totalPages: Math.ceil(totalCount / filters.limit),
    currentPage: filters.page,
    filterMeta,
  };
}
