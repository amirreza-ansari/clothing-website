import "server-only";
import { NextResponse } from "next/server";
import type { QueryFilter, Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { CategoryModel } from "@/models/Category";
import { ProductModel, type ProductDocument } from "@/models/Product";
import { UserModel } from "@/models/User";
import { ensureFreshDynamicProductPrices, serializePricing } from "@/lib/pricing";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 16;
const MAX_LIMIT = 100;

type SortOption = "popular" | "cheapest" | "expensive" | "discount" | "newest";

type ProductFilters = {
  categoryIds: Types.ObjectId[] | null;
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  cpu: string[];
  ram: number[];
  gpu: string[];
  screenSizes: string[];
  inStock: boolean | null;
  colors: string[];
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

const FINAL_PRICE_EXPRESSION = {
  $round: [
    {
      $multiply: [
        "$price",
        { $subtract: [1, { $divide: ["$discountPercent", 100] }] },
      ],
    },
    0,
  ],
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
  return Number.isInteger(value) && value > 0 ? value : fallback;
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
    categorySlug: searchParams.get("category")?.trim().toLowerCase() || null,
    brands: parseCsv(searchParams.get("brands")),
    minPrice: parseOptionalNumber(searchParams.get("minPrice")),
    maxPrice: parseOptionalNumber(searchParams.get("maxPrice")),
    cpu: parseCsv(searchParams.get("cpu")),
    ram: parseCsv(searchParams.get("ram")).map(Number).filter(
      (value) => Number.isInteger(value) && value > 0,
    ),
    gpu: parseCsv(searchParams.get("gpu")),
    screenSizes: parseCsv(searchParams.get("screenSize")),
    inStock: parseOptionalBoolean(searchParams.get("inStock")),
    colors: parseCsv(searchParams.get("colors"), false),
    sort: parseSort(searchParams.get("sort")),
    page,
    limit,
  };
}

async function resolveCategoryIds(slug: string | null): Promise<Types.ObjectId[] | null> {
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

    const childIds = children.map((child) => child._id);
    categoryIds.push(...childIds);
    frontier = childIds;
  }

  return categoryIds;
}

function buildProductQuery(
  filters: ProductFilters,
  { excludeBrands = false } = {},
): QueryFilter<ProductDocument> {
  const conditions: QueryFilter<ProductDocument>[] = [];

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
      stock: filters.inStock ? { $gt: 0 } : { $lte: 0 },
    });
  }

  if (filters.colors.length > 0) {
    conditions.push({ colors: { $in: filters.colors } });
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

async function getFavoriteProductIds(): Promise<Set<string>> {
  const userId = await getSessionUserId();
  if (!userId) return new Set();

  const user = await UserModel.findById(userId)
    .select("favoriteProductIds")
    .lean();

  return new Set(
    (user?.favoriteProductIds ?? []).map((productId) => String(productId)),
  );
}

function serializeProduct(
  product: ProductDocument,
  favoriteProductIds: Set<string>,
): Product {
  return {
    _id: product._id.toString(),
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    price: product.price,
    discountPercent: product.discountPercent,
    finalPrice: product.finalPrice,
    stock: product.stock,
    images: product.images ?? [],
    colors: product.colors ?? [],
    categoryId: product.categoryId.toString(),
    specs: product.specs,
    warranty: product.warranty,
    badges: product.badges ?? [],
    rating: product.rating,
    isFavorite: favoriteProductIds.has(product._id.toString()),
    pricing: serializePricing(product.pricing),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export async function GET(request: Request) {
  try {
    await connectDB();
    await ensureFreshDynamicProductPrices();

    const { searchParams } = new URL(request.url);
    const favoriteProductIds = await getFavoriteProductIds();
    const { categorySlug, ...parsedFilters } = parseSearchParams(searchParams);
    const filters: ProductFilters = {
      ...parsedFilters,
      categoryIds: await resolveCategoryIds(categorySlug),
    };

    const productQuery = buildProductQuery(filters);
    const priceMatch = buildPriceMatch(filters);
    const skip = (filters.page - 1) * filters.limit;
    const sort = SORT_STAGES[filters.sort];

    const [products, countResult, priceMeta, brandMeta] = await Promise.all([
      ProductModel.aggregate<ProductDocument>([
        { $match: productQuery },
        { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
        { $match: priceMatch },
        { $sort: sort },
        { $skip: skip },
        { $limit: filters.limit },
      ]),
      ProductModel.aggregate<{ totalCount: number }>([
        { $match: productQuery },
        { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
        { $match: priceMatch },
        { $count: "totalCount" },
      ]),
      ProductModel.aggregate<{ minAvailablePrice: number; maxAvailablePrice: number }>([
        { $match: buildProductQuery(filters) },
        { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
        {
          $group: {
            _id: null,
            minAvailablePrice: { $min: "$finalPrice" },
            maxAvailablePrice: { $max: "$finalPrice" },
          },
        },
        { $project: { _id: 0, minAvailablePrice: 1, maxAvailablePrice: 1 } },
      ]),
      ProductModel.aggregate<{ name: string; slug: string; count: number }>([
        { $match: buildProductQuery(filters, { excludeBrands: true }) },
        { $addFields: { finalPrice: FINAL_PRICE_EXPRESSION } },
        { $match: priceMatch },
        {
          $group: {
            _id: "$brand",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
        {
          $project: {
            _id: 0,
            name: "$_id",
            slug: { $toLower: "$_id" },
            count: 1,
          },
        },
      ]),
    ]);

    const totalCount = countResult[0]?.totalCount ?? 0;
    const priceBounds = priceMeta[0] ?? { minAvailablePrice: 0, maxAvailablePrice: 0 };

    return NextResponse.json({
      products: products.map((product) =>
        serializeProduct(product, favoriteProductIds),
      ),
      totalCount,
      totalPages: Math.ceil(totalCount / filters.limit),
      currentPage: filters.page,
      filterMeta: {
        minAvailablePrice: priceBounds.minAvailablePrice,
        maxAvailablePrice: priceBounds.maxAvailablePrice,
        availableBrands: brandMeta,
      },
    });
  } catch (error) {
    console.error("Products listing error:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
