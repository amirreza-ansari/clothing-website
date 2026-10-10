import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { deleteSupportMessage, getSupportThread, sendSupportMessage, updateSupportThread } from "@/lib/support";
import { parseSupportMessageFormData } from "@/lib/support-validation";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

function unauthorized() { return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 }); }

export async function GET(_request: Request, { params }: Context) {
  if (!(await isAdminRequest())) return unauthorized();
  const result = await getSupportThread((await params).id, { type: "admin" });
  if (!result) return NextResponse.json({ error: "گفت‌وگو پیدا نشد." }, { status: 404 });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: Context) {
  if (!(await isAdminRequest())) return unauthorized();
  try {
    await sendSupportMessage((await params).id, { type: "admin" }, parseSupportMessageFormData(await request.formData()));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ارسال پیام ممکن نشد." }, { status: 400 });
  }
}

export async function PATCH(request: Request, { params }: Context) {
  if (!(await isAdminRequest())) return unauthorized();
  try {
    const body = await request.json() as { action?: string };
    if (body.action !== "close" && body.action !== "reopen") return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
    await updateSupportThread((await params).id, body.action);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تغییر وضعیت تیکت ممکن نشد." }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  if (!(await isAdminRequest())) return unauthorized();
  try {
    const url = new URL(request.url);
    const messageId = url.searchParams.get("messageId");
    if (!messageId) return NextResponse.json({ error: "شناسه پیام لازم است." }, { status: 400 });
    await deleteSupportMessage((await params).id, messageId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "حذف پیام ممکن نشد." }, { status: 400 });
  }
}
