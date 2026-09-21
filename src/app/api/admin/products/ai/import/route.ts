import { readProductAiJson, productAiJson as json } from "@/lib/admin-product-ai-request";
import { AdminInputError } from "@/lib/admin-validation";
import { getAdminCategoryOptions } from "@/lib/admin-categories";
import { getBrands, getBrandCategories } from "@/lib/brands";
import { connectDB } from "@/lib/db";
import { PRODUCT_AI_MESSAGES, ProductAiFailure } from "@/lib/product-ai";
import { importProductPage, parseProductPageRequest, ProductPageFailure } from "@/lib/product-page-import";
import { ProductModel } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function POST(request: Request) {
  const body = await readProductAiJson(request);
  if ("response" in body) return body.response;
  try {
    const input = parseProductPageRequest(body.data);
    await connectDB();
    const [categories, brands, brandCategories] = await Promise.all([getAdminCategoryOptions(), getBrands(), getBrandCategories()]);
    const result = await importProductPage(input.url, { categories, brands, brandCategories });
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
    return json(result);
  } catch (error) {
    if (error instanceof AdminInputError) return json({ error: error.message }, 400);
    if (error instanceof ProductPageFailure) return json({ error: error.message }, 422);
    if (error instanceof ProductAiFailure) return json({ error: PRODUCT_AI_MESSAGES[error.code] }, 503);
    return json({ error: "وارد کردن محصول از نشانی انجام نشد؛ دوباره تلاش کنید." }, 503);
  }
}
