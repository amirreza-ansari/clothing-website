import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { AdminInputError } from "@/lib/admin-validation";
import { readBoundedJson } from "@/lib/chat/provider";
import { parseGenerationRequest } from "@/lib/blog/generation-contract";
import { generateProductDraft, getGeneration, latestGeneration } from "@/lib/blog/generation";
import { generationAvailable, GenerationFailure, GENERATION_MESSAGES } from "@/lib/blog/generation-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;
const headers = { "Cache-Control": "private, no-store" };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers });

export async function GET(request: Request) {
  if (!(await isAdminRequest())) return json({ error: "ابتدا وارد حساب مدیریت شوید." }, 401);
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const productId = params.get("productId");
  if ((id && !/^[a-f\d-]{36}$/.test(id)) || (productId && !/^[a-f\d]{24}$/i.test(productId)))
    return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const generation = id ? await getGeneration(id) : productId ? await latestGeneration(productId) : null;
    return json({ available: generationAvailable(), generation });
  } catch { return json({ error: "دریافت وضعیت ساخت مقاله انجام نشد. دوباره تلاش کنید." }, 503); }
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) return json({ error: "ابتدا وارد حساب مدیریت شوید." }, 401);
  // Unlike Server Actions, route handlers need their own browser-origin check.
  const origin = request.headers.get("origin");
  const allowed = [new URL(request.url).origin];
  if (process.env.APP_BASE_URL) {
    try { allowed.push(new URL(process.env.APP_BASE_URL).origin); } catch { /* invalid deployment URL is not trusted */ }
  }
  if ((origin && !allowed.includes(origin)) || request.headers.get("sec-fetch-site") === "cross-site")
    return json({ error: "مبدأ درخواست معتبر نیست." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "قالب درخواست معتبر نیست." }, 415);
  let raw: unknown;
  try { raw = await readBoundedJson(request.body, 220000); }
  catch { return json({ error: "حجم یا قالب درخواست معتبر نیست." }, 400); }
  try {
    const generation = await generateProductDraft(parseGenerationRequest(raw), undefined, (work) => {
      after(async () => {
        await work();
        revalidatePath("/admin/blog", "layout");
      });
    });
    if (generation.status === "completed") revalidatePath("/admin/blog", "layout");
    return json({ generation }, generation.status === "running" ? 202 : 200);
  } catch (error) {
    if (error instanceof AdminInputError) return json({ error: error.message }, 400);
    if (error instanceof GenerationFailure) return json({ error: GENERATION_MESSAGES[error.code], code: error.code }, error.status);
    return json({ error: "ساخت مقاله انجام نشد. وضعیت درخواست را بررسی کنید؛ محصول محفوظ است." }, 503);
  }
}
