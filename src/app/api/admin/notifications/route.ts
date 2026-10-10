import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { listAdminNotifications } from "@/lib/admin-notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  return NextResponse.json(
    { notifications: await listAdminNotifications() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
