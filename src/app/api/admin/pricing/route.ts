import "server-only";

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { getCurrencyRates } from "@/lib/services/nerkh-api";
import { refreshDynamicProductPrices } from "@/lib/pricing";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const dynamicProductCount = await ProductModel.countDocuments({
      "pricing.mode": "dynamic",
    });
    const { rates, fetchedAt, fromCache } = await getCurrencyRates();

    return NextResponse.json({
      rates: {
        USD: rates.USD ?? null,
        AED: rates.AED ?? null,
      },
      fetchedAt: fetchedAt.toISOString(),
      fromCache,
      dynamicProductCount,
    });
  } catch (error) {
    console.error("Admin pricing status error:", error);
    return NextResponse.json({ error: "Failed to load pricing status" }, { status: 500 });
  }
}

export async function POST() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await refreshDynamicProductPrices({ forceRefresh: true });
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Admin pricing refresh error:", error);
    return NextResponse.json({ error: "Failed to refresh dynamic prices" }, { status: 500 });
  }
}
