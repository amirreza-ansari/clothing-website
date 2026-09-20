import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { apiError } from "@/lib/api-error";
import { serializeProduct } from "@/lib/catalog/serialize";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
import { ProductModel } from "@/models/Product";

export const dynamic = "force-dynamic";

/** Refresh the catalog prices held in a browser's persisted cart. */
export async function GET(request: Request) {
  const ids = [...new Set((new URL(request.url).searchParams.get("ids") ?? "").split(",").filter(Boolean))];
  if (ids.length > 100 || ids.some((id) => !/^[a-f\d]{24}$/i.test(id))) {
    return NextResponse.json({ error: "شناسه محصولات معتبر نیست." }, { status: 400 });
  }
  if (!ids.length) return NextResponse.json([]);
  try {
    await connectDB();
    await ensureFreshDynamicProductPrices();
    const products = await ProductModel.find({ _id: { $in: ids } }).limit(100).maxTimeMS(3000).lean();
    return NextResponse.json(products.map((product) => serializeProduct(product)), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error, "Cart product prices");
  }
}
