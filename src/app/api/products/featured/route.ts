import { availableStockExpression } from "@/lib/payment-lifecycle";
import "server-only";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentFavoriteProductIds } from "@/lib/favorites";
import { serializeProduct } from "@/lib/catalog/serialize";
import { apiError } from "@/lib/api-error";
import { ProductModel } from "@/models/Product";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await connectDB();
    await ensureFreshDynamicProductPrices();

    const { searchParams } = new URL(request.url);
    const favoriteProductIds = await getCurrentFavoriteProductIds();
    const section = searchParams.get("section") || "popular";
    const requestedLimit = Number(searchParams.get("limit") ?? 12);
    const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 24) : 12;

    let query = {};
    let sort: Record<string, 1 | -1> = { createdAt: -1 };

    switch (section) {
      case "popular":
        query = { $expr: { $gt: [availableStockExpression, 0] } };
        sort = { rating: -1, createdAt: -1 };
        break;
      case "deals":
        query = { discountPercent: { $gt: 0 }, $expr: { $gt: [availableStockExpression, 0] } };
        sort = { discountPercent: -1 };
        break;
      case "bestsellers":
        query = { $expr: { $gt: [availableStockExpression, 0] } };
        sort = { rating: -1 };
        break;
      default:
        query = { $expr: { $gt: [availableStockExpression, 0] } };
    }

    const products = await ProductModel.find(query)
      .sort(sort)
      .limit(limit)
      .lean();

    const formatted = products.map((product) => serializeProduct(
      product as unknown as Record<string, unknown>, favoriteProductIds,
    ));

    return NextResponse.json(formatted);
  } catch (error) {
    return apiError(error, "Featured products");
  }
}
