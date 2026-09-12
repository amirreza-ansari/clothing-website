import "server-only";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { ProductModel } from "@/models/Product";
import { UserModel } from "@/models/User";
import { ensureFreshDynamicProductPrices, serializePricing } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await connectDB();
    await ensureFreshDynamicProductPrices();

    const { searchParams } = new URL(request.url);
    const userId = await getSessionUserId();
    const user = userId
      ? await UserModel.findById(userId)
          .select("favoriteProductIds")
          .lean()
      : null;
    const favoriteProductIds = new Set(
      (user?.favoriteProductIds ?? []).map((productId) => String(productId)),
    );
    const section = searchParams.get("section") || "popular";
    const limit = parseInt(searchParams.get("limit") || "12", 10);

    let query = {};
    let sort: Record<string, 1 | -1> = { createdAt: -1 };

    switch (section) {
      case "popular":
        query = { stock: { $gt: 0 } };
        sort = { rating: -1, createdAt: -1 };
        break;
      case "deals":
        query = { discountPercent: { $gt: 0 }, stock: { $gt: 0 } };
        sort = { discountPercent: -1 };
        break;
      case "bestsellers":
        query = { stock: { $gt: 0 } };
        sort = { rating: -1 };
        break;
      default:
        query = { stock: { $gt: 0 } };
    }

    const products = await ProductModel.find(query)
      .sort(sort)
      .limit(limit)
      .populate("categoryId", "name slug")
      .lean();

    const formatted = products.map((p) => ({
      _id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: p.price,
      discountPercent: p.discountPercent,
      finalPrice: Math.round(p.price * (1 - p.discountPercent / 100)),
      stock: p.stock,
      images: p.images,
      specs: p.specs,
      warranty: p.warranty,
      badges: p.badges,
      rating: p.rating,
      isFavorite: favoriteProductIds.has(p._id.toString()),
      pricing: serializePricing(p.pricing),
      category: p.categoryId,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Featured products error:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
