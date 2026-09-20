import "server-only";
import sharp from "sharp";
import { detectImageType } from "@/lib/image-signature";

/** Validate a usable photo, then classify its background without rejecting other backgrounds. */
export async function inspectProductPhoto(input: Buffer): Promise<{ score: number; whiteBackground: boolean } | null> {
  try {
    if (!detectImageType(input)) return null;
    const source = sharp(input, { failOn: "error", limitInputPixels: 20_000_000 }).timeout({ seconds: 2 });
    const metadata = await source.metadata();
    const { width = 0, height = 0 } = metadata;
    const ratio = Math.max(width, height) / Math.min(width, height);
    if (Math.max(width, height) < 600 || Math.min(width, height) < 300 || ratio > 2.5 || (metadata.pages ?? 1) > 1) return null;

    // Transparent cutouts are evaluated as they will look on a white product card.
    const pixels = await source.autoOrient().flatten({ background: "#ffffff" })
      .resize({ width: 96, height: 96, fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const w = pixels.info.width;
    const h = pixels.info.height;
    const white = new Uint8Array(w * h);
    const min = [255, 255, 255], max = [0, 0, 0];
    for (let i = 0; i < white.length; i++) {
      const offset = i * pixels.info.channels;
      const r = pixels.data[offset], g = pixels.data[offset + 1], b = pixels.data[offset + 2];
      [r, g, b].forEach((value, channel) => { min[channel] = Math.min(min[channel], value); max[channel] = Math.max(max[channel], value); });
      white[i] = Math.min(r, g, b) >= 245 && Math.max(r, g, b) - Math.min(r, g, b) <= 8 ? 1 : 0;
    }
    if (Math.max(...max.map((value, channel) => value - min[channel])) < 12) return null;

    // Check each side: a white wall over a desk is not a white product background.
    const band = Math.max(2, Math.floor(Math.min(w, h) * 0.04));
    const sides = [{ total: 0, white: 0 }, { total: 0, white: 0 }, { total: 0, white: 0 }, { total: 0, white: 0 }];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      [y < band, y >= h - band, x < band, x >= w - band].forEach((included, side) => {
        if (included) { sides[side].total++; sides[side].white += white[y * w + x]; }
      });
    }
    const borderScore = Math.min(...sides.map((side) => side.white / side.total));

    // Only white connected to the outside counts as background, not a bright laptop screen.
    const background = new Uint8Array(w * h);
    const queue: number[] = [];
    function add(index: number) {
      if (white[index] && !background[index]) { background[index] = 1; queue.push(index); }
    }
    for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
    for (let i = 0; i < queue.length; i++) {
      const index = queue[i], x = index % w, y = Math.floor(index / w);
      if (x > 0) add(index - 1);
      if (x + 1 < w) add(index + 1);
      if (y > 0) add(index - w);
      if (y + 1 < h) add(index + w);
    }
    const coverage = queue.length / background.length;
    if (coverage > 0.9) return null;
    return { score: borderScore * 100 + Math.min(width * height / 1_000_000, 4), whiteBackground: borderScore >= 0.94 && coverage >= 0.25 };
  } catch { return null; }
}

/** Conservative white-background check, not a guarantee of model identity or image rights. */
export async function inspectCatalogPhoto(input: Buffer): Promise<{ score: number } | null> {
  const result = await inspectProductPhoto(input);
  return result?.whiteBackground ? { score: result.score } : null;
}

/** Photo pages may include reviews as a fallback, but not documents or social feeds. */
export function isProductPhotoSource(url: string): boolean {
  try {
    const parsed = new URL(url);
    return !/\.pdf$/i.test(parsed.pathname)
      && !/(?:^|\.)(?:youtube\.com|youtu\.be|pinterest\.com|reddit\.com)$/.test(parsed.hostname);
  } catch { return false; }
}

/** Prefer catalog sources; editorial pages remain available for fallback images. */
export function isCatalogPhotoSource(url: string, title: string): boolean {
  try {
    const parsed = new URL(url);
    return isProductPhotoSource(url)
      && !/(?:^|\.)(?:notebookcheck\.net|laptopmedia\.com)$/.test(parsed.hostname)
      && !/(?:^|[\s/_.-])(?:reviews?|hands-on|unboxing|wallpapers?|lifestyle)(?:$|[\s/_.-])/i.test(`${decodeURIComponent(parsed.pathname)} ${title}`)
      && !/بررسی|نقد|آنباکس|جعبه‌گشایی/.test(title);
  } catch { return false; }
}
