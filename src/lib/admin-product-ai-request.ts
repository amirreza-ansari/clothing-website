import "server-only";
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { readBoundedJson } from "@/lib/chat/provider";

export const productAiJson = (value: unknown, status = 200) => NextResponse.json(value, {
  status, headers: { "Cache-Control": "private, no-store" },
});

export async function readProductAiJson(request: Request): Promise<{ data: unknown } | { response: Response }> {
  if (!(await isAdminRequest())) return { response: productAiJson({ error: "ابتدا وارد حساب مدیریت شوید." }, 401) };
  const origins = [new URL(request.url).origin];
  if (process.env.APP_BASE_URL) {
    try { origins.push(new URL(process.env.APP_BASE_URL).origin); } catch { /* Ignore invalid deployment URL. */ }
  }
  const origin = request.headers.get("origin");
  if ((origin && !origins.includes(origin)) || request.headers.get("sec-fetch-site") === "cross-site")
    return { response: productAiJson({ error: "مبدأ درخواست معتبر نیست." }, 403) };
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return { response: productAiJson({ error: "قالب درخواست معتبر نیست." }, 415) };
  try { return { data: await readBoundedJson(request.body, 12000) }; }
  catch { return { response: productAiJson({ error: "حجم یا قالب درخواست معتبر نیست." }, 400) }; }
}
