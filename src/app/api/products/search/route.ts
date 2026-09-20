import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { apiError } from "@/lib/api-error";
import { productSearchConditions } from "@/lib/catalog/search";
import { serializeProduct } from "@/lib/catalog/serialize";
import { ProductModel } from "@/models/Product";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const conditions = productSearchConditions(new URL(request.url).searchParams.get("q") ?? "");
  if (!conditions.length) return NextResponse.json([]);
  try {
    await connectDB();
    // Suggestions use stored prices; the product page refreshes dynamic prices.
    const products = await ProductModel.find({ $and: conditions })
      .select("name slug brand images price discountPercent pricing stock reservedStock rating specs warranty badges colors")
      .sort({ rating: -1, _id: 1 }).limit(6).maxTimeMS(3000).lean();
    return NextResponse.json(products.map((product) => serializeProduct(product)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error, "Product search");
  }
}
