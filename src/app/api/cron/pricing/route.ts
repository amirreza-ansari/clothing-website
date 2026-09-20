import { withCronLease } from "@/lib/cron-lease";
import { apiError } from "@/lib/api-error";
import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { refreshDynamicProductPrices } from "@/lib/pricing";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const expected = `Bearer ${secret}`;
  const actual = request.headers.get("authorization") ?? "";

  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);

  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export async function GET(request: Request) {
  return refresh(request);
}

export async function POST(request: Request) {
  return refresh(request);
}

async function refresh(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "دسترسی به این عملیات مجاز نیست." }, { status: 401 });
  }

  try {
    const summary = await withCronLease("pricing", () => refreshDynamicProductPrices({ forceRefresh: true }));
    return NextResponse.json(summary ?? { skipped: true });
  } catch (error) {
    return apiError(error, "Scheduled pricing refresh error:");
  }
}
