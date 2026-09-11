import { NextResponse, type NextRequest } from "next/server";
import { getShippingTimeSlots } from "@/lib/shipping-options";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");

  return NextResponse.json({
    slots: getShippingTimeSlots(date),
  });
}
