import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { markAdminNotificationViewed } from "@/lib/admin-notifications";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  await markAdminNotificationViewed((await params).id);
  return NextResponse.json({ ok: true });
}
