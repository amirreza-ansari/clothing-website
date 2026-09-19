import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { AdminInputError } from "@/lib/admin-validation";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { getBrands, getBrandCategories } from "@/lib/brands";
import { readBoundedJson } from "@/lib/chat/provider";
import { connectDB } from "@/lib/db";
import { parseProductAiRequest } from "@/lib/product-ai-contract";
import { generateProductFields, ProductAiFailure, PRODUCT_AI_MESSAGES } from "@/lib/product-ai";
import { ProductModel } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  if (!(await isAdminRequest())) return json({ error: "ابتدا وارد حساب مدیریت شوید." }, 401);
  const allowedOrigins = [new URL(request.url).origin];
  if (process.env.APP_BASE_URL) {
    try { allowedOrigins.push(new URL(process.env.APP_BASE_URL).origin); } catch { /* ignore invalid deployment URL */ }
  }
  const origin = request.headers.get("origin");
  if ((origin && !allowedOrigins.includes(origin)) || request.headers.get("sec-fetch-site") === "cross-site")
    return json({ error: "مبدأ درخواست معتبر نیست." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "قالب درخواست معتبر نیست." }, 415);
  let raw: unknown;
  try { raw = await readBoundedJson(request.body, 30000); }
  catch { return json({ error: "حجم یا قالب درخواست معتبر نیست." }, 400); }
  try {
    const input = parseProductAiRequest(raw);
    await connectDB();
    const [categories, brands, brandCategories] = input.mode === "autofill"
      ? await Promise.all([getAdminCategoryOptions(), getBrands(), getBrandCategories()]) : [[], [], []];
    const result = await generateProductFields(input, { categories, brands, brandCategories });
    if (result.fields.slug) {
      const base = result.fields.slug;
      const rows = await ProductModel.find({ slug: { $regex: `^${base}(?:-[0-9]+)?$` },
        ...(input.productId ? { _id: { $ne: input.productId } } : {}) }).select("slug").lean();
      const used = new Set(rows.map((row) => row.slug));
      let candidate = base;
      let suffix = 2;
      while (used.has(candidate)) candidate = `${base}-${suffix++}`;
      result.fields.slug = candidate;
    }
    // Suggestions only: the existing save endpoint remains the sole product writer.
    return json(result);
  } catch (error) {
    if (error instanceof AdminInputError) return json({ error: error.message }, 400);
    if (error instanceof ProductAiFailure) return json({ error: PRODUCT_AI_MESSAGES[error.code] }, error.code === "invalid_output" ? 502 : 503);
    return json({ error: "تکمیل هوشمند انجام نشد. دوباره تلاش کنید یا فرم را دستی تکمیل کنید." }, 503);
  }
}
