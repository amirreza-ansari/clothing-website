import { GetObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { isAdminRequest } from "@/lib/admin-auth";
import { getProductImageKeyFromUrl } from "@/lib/storage-helper";
import { s3 } from "@/lib/s3";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!(await isAdminRequest())) return Response.json({ error: "ابتدا وارد مدیریت شوید." }, { status: 401 });
  const url = new URL(request.url).searchParams.get("url") ?? "";
  const key = getProductImageKeyFromUrl(url);
  // Read only product objects in our own bucket, never fetch arbitrary remote URLs.
  if (!key || !key.startsWith("products/") || key.includes("..") || key.includes("\\")) return Response.json({ error: "تصویر باید از تصاویر بارگذاری‌شده محصول باشد." }, { status: 400 });
  try {
    const object = await s3.send(new GetObjectCommand({ Bucket: process.env.LIARA_BUCKET_NAME, Key: key }), { abortSignal: AbortSignal.timeout(15000) });
    if (!object.Body || (object.ContentLength ?? 0) > 10 * 1024 * 1024) throw new Error("Invalid image size");
    const bytes = await object.Body.transformToByteArray();
    if (bytes.length > 10 * 1024 * 1024) throw new Error("Image too large");
    const image = await sharp(bytes, { limitInputPixels: 40000000 }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "خواندن تصویر برای انتخاب رنگ ممکن نشد." }, { status: 422 });
  }
}
