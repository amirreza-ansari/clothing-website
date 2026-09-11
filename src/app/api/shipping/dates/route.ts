import "server-only";
import { NextResponse } from "next/server";
import { getAvailableDeliveryDates } from "@/lib/services/tipax";

export const dynamic = "force-dynamic";

const DEFAULT_DELIVERY_TIME_SLOTS = ["۱۴ تا ۱۶", "۱۶ تا ۱۸"] as const;

export async function GET() {
  return NextResponse.json({
    dates: getAvailableDeliveryDates(),
    timeSlots: DEFAULT_DELIVERY_TIME_SLOTS,
  });
}
