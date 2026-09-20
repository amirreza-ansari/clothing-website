import { readProductAiJson, productAiJson as json } from "@/lib/admin-product-ai-request";
import { isRecord } from "@/lib/product-ai-contract";
import { productImageSourceUrl } from "@/lib/product-image-url";
import { fetchProductImageSource } from "@/lib/product-image-fetch";
import { getImageOptimizationSettings } from "@/lib/image-optimization";
import { ProductImageError, uploadProductImage } from "@/lib/storage-helper";
import { inspectProductPhoto } from "@/lib/product-image-quality";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readProductAiJson(request);
  if ("response" in body) return body.response;
  const url = isRecord(body.data) ? productImageSourceUrl(body.data.url) : null;
  if (!url) return json({ error: "نشانی تصویر معتبر نیست." }, 400);
  try {
    const downloaded = await fetchProductImageSource(url, "image", 12000);
    if (!await inspectProductPhoto(downloaded.body))
      throw new ProductImageError("این عکس کیفیت کافی برای فروشگاه ندارد. عکس دیگری انتخاب کنید.");
    const file = new File([new Uint8Array(downloaded.body)], "product-photo", { type: downloaded.contentType });
    const image = await uploadProductImage(file, file.name, "products", await getImageOptimizationSettings(), { whiteBackground: true });
    return json({ image }, 201);
  } catch (error) {
    return json({ error: error instanceof ProductImageError ? error.message
      : "دریافت یا ذخیره این تصویر ممکن نشد. تصویر دیگری انتخاب کنید یا آن را دستی بارگذاری کنید." }, 422);
  }
}
