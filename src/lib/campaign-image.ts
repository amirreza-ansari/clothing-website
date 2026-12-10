const bundled = new Set(["/images/hero/laptop-2026.png", "/images/hero/gaming-laptop1.png", "/images/hero/accessories.png", "/images/promo/gaming.png", "/images/promo/accessories.png"]);
export function campaignImage(src: string) {
  return bundled.has(src) ? src.replace(/\.png$/, ".webp") : src;
}
