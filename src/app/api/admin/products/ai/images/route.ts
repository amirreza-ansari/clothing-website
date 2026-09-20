import { AdminInputError, textField } from "@/lib/admin-validation";
import { readProductAiJson, productAiJson as json } from "@/lib/admin-product-ai-request";
import { isRecord } from "@/lib/product-ai-contract";
import { findProductImages } from "@/lib/product-image-search";
import { ProductAiFailure } from "@/lib/product-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const messages = {
  configuration: "جستجوی هوشمند تصاویر تنظیم نشده است. می‌توانید تصاویر را دستی بارگذاری کنید.",
  provider: "ارتباط با سرویس جستجوی تصاویر برقرار نشد. دوباره تلاش کنید یا تصویر را دستی بارگذاری کنید.",
  timeout: "زمان جستجوی تصاویر به پایان رسید. دوباره تلاش کنید.",
  invalid_output: "پاسخ جستجوی تصاویر معتبر نبود. دوباره تلاش کنید.",
};

export async function POST(request: Request) {
  const body = await readProductAiJson(request);
  if ("response" in body) return body.response;
  try {
    if (!isRecord(body.data)) throw new AdminInputError("اطلاعات محصول معتبر نیست.");
    const description = textField(body.data.description, "نام و مدل محصول", 1000);
    return json(await findProductImages(description));
  } catch (error) {
    if (error instanceof AdminInputError) return json({ error: error.message }, 400);
    if (error instanceof ProductAiFailure) return json({ error: messages[error.code] }, 503);
    return json({ error: "جستجوی تصاویر انجام نشد. دوباره تلاش کنید یا تصویر را دستی بارگذاری کنید." }, 503);
  }
}
