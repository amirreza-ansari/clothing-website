export const SITEMAP_PAGE_SIZE = 5000;
export type SitemapEntry = { url: string; lastModified?: Date | string };
export function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function isAbsoluteHttpUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function sitemapXml(entries: SitemapEntry[]): string {
  const validEntries = entries.filter(entry => isAbsoluteHttpUrl(entry?.url));
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${validEntries.map(entry => {
    const date = entry.lastModified ? new Date(entry.lastModified) : null;
    return `<url><loc>${xmlEscape(entry.url)}</loc>${date && !Number.isNaN(date.getTime()) ? `<lastmod>${date.toISOString()}</lastmod>` : ""}</url>`;
  }).join("")}</urlset>`;
}
export function sitemapIndexXml(urls: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.filter(isAbsoluteHttpUrl).map(url => `<sitemap><loc>${xmlEscape(url)}</loc></sitemap>`).join("")}</sitemapindex>`;
}
/** The overlap of a global sitemap page with one source collection. */
export function sitemapSlice(offset: number, count: number, page: number) {
  const start = Math.max(offset, page * SITEMAP_PAGE_SIZE);
  const end = Math.min(offset + count, (page + 1) * SITEMAP_PAGE_SIZE);
  return { skip: Math.max(0, start - offset), limit: Math.max(0, end - start) };
}
