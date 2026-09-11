import "server-only";
import { NextResponse } from "next/server";
import { getFallbackDeliveryDates } from "@/lib/shipping-options";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    dates: getFallbackDeliveryDates(),
  });
}
