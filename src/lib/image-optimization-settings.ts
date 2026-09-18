import type { ImageOptimizationSettings } from "@/types/site-content";

export const DEFAULT_IMAGE_OPTIMIZATION: ImageOptimizationSettings = {
  maxLongEdge: 2048,
  quality: 82,
  targetBytes: 300 * 1024,
};

/** Old storefront documents have no targetBytes; apply defaults per field. */
export function normalizeImageOptimizationSettings(
  settings?: Partial<ImageOptimizationSettings> | null,
): ImageOptimizationSettings {
  function bounded(value: number | undefined, fallback: number, min: number, max: number) {
    return typeof value === "number" && Number.isFinite(value)
      ? Math.min(max, Math.max(min, Math.round(value)))
      : fallback;
  }
  return {
    maxLongEdge: bounded(settings?.maxLongEdge, DEFAULT_IMAGE_OPTIMIZATION.maxLongEdge, 512, 4096),
    quality: bounded(settings?.quality, DEFAULT_IMAGE_OPTIMIZATION.quality, 60, 95),
    targetBytes: bounded(settings?.targetBytes, DEFAULT_IMAGE_OPTIMIZATION.targetBytes, 100 * 1024, 1024 * 1024),
  };
}
