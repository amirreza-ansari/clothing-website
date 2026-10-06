import { withCronLease } from "@/lib/cron-lease";
import "server-only";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { recoverPayments } from "@/lib/payment-lifecycle";
import { processSmsOutbox } from "@/lib/sms";
import { apiError } from "@/lib/api-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return NextResponse.json({ error: "دسترسی به این عملیات مجاز نیست." }, { status: 401 });
  }
  try {
    const result = await withCronLease("fulfillment", async () => ({ payments: await recoverPayments(), sms: await processSmsOutbox() }));
    return NextResponse.json(result ?? { skipped: true });
  }
  catch (error) { return apiError(error, "Payment recovery"); }
}
