import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { listSupportThreads } from "@/lib/support";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "برای ادامه وارد حساب مدیریت شوید." }, { status: 401 });
  const url = new URL(request.url);
  const threads = await listSupportThreads({ type: "admin" }, { status: url.searchParams.get("status") ?? "", q: url.searchParams.get("q") ?? "" });
  return NextResponse.json({ threads }, { headers: { "Cache-Control": "no-store" } });
}
