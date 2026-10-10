import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { createSupportThread, getCustomerOrderOptions, listSupportThreads } from "@/lib/support";
import { parseSupportMessageFormData } from "@/lib/support-validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const [threads, orders] = await Promise.all([listSupportThreads({ type: "user", userId }), getCustomerOrderOptions(userId)]);
  return NextResponse.json({ threads, orders }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  try {
    const input = parseSupportMessageFormData(await request.formData(), true);
    const id = await createSupportThread(userId, input);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ارسال تیکت ممکن نشد." }, { status: 400 });
  }
}
