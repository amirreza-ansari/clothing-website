import { productImageSourceUrl } from "@/lib/product-image-url";

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (match, entity: string) => {
    if (entity.startsWith("#")) {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ({ amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" } as Record<string, string>)[entity.toLowerCase()] ?? match;
  });
}

function attributes(tag: string) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
    .map((match) => [match[1].toLowerCase(), decodeEntities(match[2] ?? match[3] ?? match[4])]));
}

/** Only explicit product/share metadata; never scrape arbitrary logos or page banners. */
export function productPageImages(html: string, pageUrl: string): string[] {
  const images = new Set<string>();
  function add(value: unknown) {
    const url = productImageSourceUrl(value, pageUrl);
    if (url && !/\.(svg|ico)(?:\?|$)/i.test(url) && images.size < 6) images.add(url);
  }
  function imageValue(value: unknown) {
    if (typeof value === "string") add(value);
    else if (Array.isArray(value)) value.slice(0, 10).forEach(imageValue);
    else if (value && typeof value === "object") {
      const image = value as Record<string, unknown>;
      add(image.contentUrl ?? image.url);
    }
  }
  function visit(value: unknown, depth = 0) {
    if (depth > 8 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.slice(0, 30).forEach((item) => visit(item, depth + 1)); return; }
    const object = value as Record<string, unknown>;
    const types = Array.isArray(object["@type"]) ? object["@type"] : [object["@type"]];
    if (types.some((type) => typeof type === "string" && /(?:^|[/#])Product$/.test(type))) imageValue(object.image);
    for (const key of ["@graph", "mainEntity"]) visit(object[key], depth + 1);
  }
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (attributes(match[1]).type?.toLowerCase() !== "application/ld+json") continue;
    try { visit(JSON.parse(match[2])); } catch { /* Ignore malformed third-party metadata. */ }
  }
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (["og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src"].includes((attrs.property ?? attrs.name ?? "").toLowerCase())) add(attrs.content);
  }
  return [...images];
}
