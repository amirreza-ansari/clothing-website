/** Keep saved editorial content in sync with the store's new identity. */
export function rebrandText(value: string): string {
  return value
    .replace(/لامرد[\s\u200c]+لپ[\s\u200c]*تاپ/g, "لپ ایران")
    .replace(/(مجله|تحریریه)\s+لامرد/g, "$1 لپ ایران")
    .replace(/\bLamerd\s+Laptop\b/gi, "Lapiran");
}

const displayFields = new Set([
  "storeName", "tagline", "description", "announcement", "title", "subtitle",
  "badge", "cta", "label", "name", "summary", "text", "question", "answer",
  "author", "authorBio", "coverAlt", "seoTitle", "seoDescription", "eyebrow",
  "browseLabel", "latestTitle", "featuredTitle", "popularTitle", "socialTitle",
  "relatedTitle",
]);

/** Transform display copy only; preserve addresses, links, IDs and other data. */
export function rebrandDisplayContent<T>(value: T): T {
  if (Array.isArray(value)) return value.map(rebrandDisplayContent) as T;
  if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
    return value;
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key,
    typeof item === "string"
      ? displayFields.has(key) ? rebrandText(item) : item
      : rebrandDisplayContent(item),
  ])) as T;
}
