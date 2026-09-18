import "server-only";

import sharp from "sharp";
import { matchesImageSignature } from "@/lib/image-signature";
import {
  ALLOWED_PRODUCT_IMAGE_TYPES,
  MAX_PRODUCT_IMAGE_BYTES,
  ProductImageError,
} from "@/lib/image-upload-policy";
import type { ImageOptimizationSettings } from "@/types/site-content";
import { getSiteContent } from "@/lib/site-content";
import {
  DEFAULT_IMAGE_OPTIMIZATION,
  normalizeImageOptimizationSettings,
} from "@/lib/image-optimization-settings";

export type OptimizedImage = {
  body: Buffer;
  contentType: "image/webp" | "image/gif";
  extension: ".webp" | ".gif";
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
  savingsPercent: number;
  targetBytes: number;
  targetMet: boolean;
};

export async function getImageOptimizationSettings(): Promise<ImageOptimizationSettings> {
  try {
    const content = await getSiteContent();
    return normalizeImageOptimizationSettings(content.imageOptimization);
  } catch (error) {
    console.error("Could not read image optimization settings; using defaults.", error);
    return { ...DEFAULT_IMAGE_OPTIMIZATION };
  }
}

function getOutputStats(originalBytes: number, body: Buffer, targetBytes: number) {
  return {
    originalBytes,
    optimizedBytes: body.byteLength,
    savingsPercent: Math.round((1 - body.byteLength / originalBytes) * 100),
    targetBytes,
    targetMet: body.byteLength <= targetBytes,
  };
}

export async function optimizeImageFile(
  file: File,
  settings?: Partial<ImageOptimizationSettings>,
): Promise<OptimizedImage> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ProductImageError("فایل تصویر انتخاب نشده است.");
  }
  if (file.size === 0) throw new ProductImageError("فایل تصویر خالی است.");
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ProductImageError("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.");
  }
  if (!(ALLOWED_PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ProductImageError(
      "فرمت تصویر مجاز نیست. از JPG، PNG، WebP، AVIF یا GIF استفاده کنید.",
    );
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (!matchesImageSignature(input.subarray(0, 32), file.type)) {
    throw new ProductImageError("محتوای فایل با فرمت تصویر مطابقت ندارد.");
  }
  const policy = normalizeImageOptimizationSettings(settings);

  try {
    const source = sharp(input, { failOn: "error", limitInputPixels: 40_000_000 });
    const metadata = await source.metadata();
    if (!metadata.width || !metadata.height) {
      throw new ProductImageError("ابعاد تصویر قابل تشخیص نیست.");
    }
    if ((metadata.pages ?? 1) > 1) {
      // Preserve the existing animated-GIF contract, never silently flatten animation.
      if (file.type !== "image/gif") {
        throw new ProductImageError("برای تصویر متحرک از فرمت GIF استفاده کنید.");
      }
      await source.clone().raw().toBuffer();
      return {
        body: input,
        contentType: "image/gif",
        extension: ".gif",
        width: metadata.width,
        height: metadata.pageHeight ?? metadata.height,
        ...getOutputStats(file.size, input, policy.targetBytes),
      };
    }

    // Decode/orient once. Every candidate uses these pixels, never a lossy candidate.
    const pixels = await source.autoOrient().resize({
      width: policy.maxLongEdge,
      height: policy.maxLongEdge,
      fit: "inside",
      withoutEnlargement: true,
    }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
    const raw = {
      width: pixels.info.width,
      height: pixels.info.height,
      channels: pixels.info.channels,
    };
    let edge = Math.max(raw.width, raw.height);
    const minEdge = Math.min(edge, 640);
    const encode = (quality: number) => sharp(pixels.data, { raw })
      .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
      .webp({ quality, alphaQuality: 100, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    const finish = (result: Awaited<ReturnType<typeof encode>>): OptimizedImage => ({
      body: result.data,
      contentType: "image/webp",
      extension: ".webp",
      width: result.info.width,
      height: result.info.height,
      ...getOutputStats(file.size, result.data, policy.targetBytes),
    });

    // Bounded search: keep quality >=60; reduce dimensions when that cannot fit.
    for (let attempt = 0; attempt < 8; attempt++) {
      const preferred = await encode(policy.quality);
      if (preferred.data.byteLength <= policy.targetBytes) return finish(preferred);
      const floor = policy.quality === 60 ? preferred : await encode(60);
      if (floor.data.byteLength <= policy.targetBytes) {
        let best = floor;
        let low = 60;
        let high = policy.quality;
        // Find a higher-quality candidate that still fits, with at most three probes.
        for (let probe = 0; probe < 3 && high - low > 1; probe++) {
          const quality = Math.floor((low + high) / 2);
          const candidate = await encode(quality);
          if (candidate.data.byteLength <= policy.targetBytes) {
            best = candidate;
            low = quality;
          } else {
            high = quality;
          }
        }
        return finish(best);
      }
      if (edge === minEdge) break;
      const scale = Math.min(0.8, Math.max(0.5, Math.sqrt(policy.targetBytes / floor.data.byteLength) * 0.9));
      edge = Math.max(minEdge, Math.floor(edge * scale));
    }
    // Do not publish an oversized image or destroy its detail just to hit a number.
    throw new ProductImageError(
      "کاهش تصویر به حجم هدف با حفظ کیفیت ممکن نشد. تصویر ساده‌تری انتخاب کنید یا حجم هدف را در تنظیمات افزایش دهید.",
    );
  } catch (error) {
    if (error instanceof ProductImageError) throw error;
    throw new ProductImageError("تصویر قابل پردازش نیست؛ فایل سالم با حداکثر ۴۰ میلیون پیکسل انتخاب کنید.");
  }
}
