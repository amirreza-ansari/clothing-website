import { AppError } from "@/lib/errors";

export const TOROB_PAGE_SIZE = 100;
const objectId = /^[a-f0-9]{24}$/;
export type TorobRequest =
  | { kind: "ids"; ids: string[] }
  | { kind: "urls"; urls: string[] }
  | { kind: "page"; page: number; sort: "date_added_desc" | "date_updated_desc" }
  | { kind: "cursor"; page: number; after?: string };

export interface TorobProduct {
  page_unique: string;
  page_url: string;
  title: string;
  current_price: number;
  old_price?: number;
  availability: boolean;
  category_name?: string;
  image_links: string[];
  spec: Record<string, string>;
  guarantee?: string;
  short_desc?: string;
  date_added: string;
  date_updated: string;
}

export interface TorobResult {
  api_version: "torob_api_v3";
  current_page: number;
  total: number | null;
  max_pages: number | null;
  next_cursor: string | null;
  products: TorobProduct[];
}

function invalid(message: string): never { throw new AppError(message, 400); }
function exactKeys(body: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(body).some(key => !allowed.includes(key))) invalid("پارامترهای درخواست با هم سازگار نیستند یا پشتیبانی نمی‌شوند.");
}

export function encodeTorobCursor(after: string, page: number): string {
  return Buffer.from(JSON.stringify({ v: 1, after, page })).toString("base64url");
}

export function parseTorobRequest(value: unknown): TorobRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid("بدنه درخواست باید یک شیء JSON باشد.");
  const body = value as Record<string, unknown>;
  for (const key of ["page_urls", "page_uniques"] as const) {
    if (!(key in body)) continue;
    exactKeys(body, [key]);
    const entries = body[key];
    const max = key === "page_urls" ? 1500 : 200;
    if (!Array.isArray(entries) || !entries.length || entries.some(item => typeof item !== "string" || !item.trim() || item.length > max)) {
      invalid(`${key} باید یک فهرست غیرخالی از رشته‌های معتبر باشد.`);
    }
    if (key === "page_uniques") return { kind: "ids", ids: [...new Set(entries as string[])] };
    for (const entry of entries as string[]) {
      try {
        const url = new URL(entry);
        if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error();
        decodeURIComponent(url.pathname);
      } catch { invalid("page_urls باید شامل نشانی‌های کامل و معتبر محصولات باشد."); }
    }
    return { kind: "urls", urls: [...new Set(entries as string[])] };
  }
  if (body.sort === "product_id_desc") {
    exactKeys(body, ["sort", "cursor"]);
    if (!("cursor" in body)) return { kind: "cursor", page: 1 };
    try {
      if (typeof body.cursor !== "string" || body.cursor.length > 300 || !/^[\w-]+$/.test(body.cursor)) throw new Error();
      const cursor = JSON.parse(Buffer.from(body.cursor, "base64url").toString("utf8"));
      if (!cursor || cursor.v !== 1 || typeof cursor.after !== "string" || !objectId.test(cursor.after)
        || !Number.isSafeInteger(cursor.page) || cursor.page < 2 || cursor.page >= Number.MAX_SAFE_INTEGER
        || encodeTorobCursor(cursor.after, cursor.page) !== body.cursor) throw new Error();
      return { kind: "cursor", after: cursor.after, page: cursor.page };
    } catch { invalid("cursor معتبر نیست؛ مقدار next_cursor پاسخ قبلی را بدون تغییر ارسال کنید."); }
  }
  exactKeys(body, ["page", "sort"]);
  if (body.sort !== "date_added_desc" && body.sort !== "date_updated_desc") invalid("پارامتر sort ارسال نشده یا معتبر نیست.");
  if (typeof body.page !== "number" || !Number.isSafeInteger(body.page) || body.page < 1
    || !Number.isSafeInteger((body.page - 1) * TOROB_PAGE_SIZE)) invalid("پارامتر page باید عدد صحیح مثبت باشد.");
  return { kind: "page", page: body.page, sort: body.sort };
}

/** Foreign hosts and unrelated paths are simply nonmatching products, never fetched. */
export function torobProductSlug(value: string, origin: string): string | null {
  const url = new URL(value);
  const expected = new URL(origin);
  const bareHost = (host: string) => host.replace(/^www\./, "");
  if (bareHost(url.hostname) !== bareHost(expected.hostname) || url.port !== expected.port) return null;
  const match = /^\/product\/([^/]+)\/?$/.exec(url.pathname);
  return match ? decodeURIComponent(match[1]) : null;
}
