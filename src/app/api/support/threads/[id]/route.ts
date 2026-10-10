import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getSupportThread, sendSupportMessage } from "@/lib/support";
import { parseSupportMessageFormData } from "@/lib/support-validation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  const { id } = await params;
  const thread = await getSupportThread(id, { type: "user", userId });
  if (!thread) return NextResponse.json({ error: "گفت‌وگو پیدا نشد." }, { status: 404 });
  return NextResponse.json(thread, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  try {
    const { id } = await params;
    await sendSupportMessage(id, { type: "user", userId }, parseSupportMessageFormData(await request.formData()));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ارسال پیام ممکن نشد." }, { status: 400 });
  }
}
