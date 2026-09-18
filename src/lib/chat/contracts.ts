import type { ChatDecision, ChatRequest, ChatResponse, ShoppingFilters } from "@/types/chat";
import { brandLabels } from "@/lib/brand-labels";

export const CHAT_HISTORY_LIMIT = 12;
export const CHAT_MESSAGE_LIMIT = 1000;
export const CHAT_BODY_BYTES = 32_000;
export const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function normalizePersian(value: string): string {
  return value.normalize("NFKC").replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\u200c\u200d\u0640\u064b-\u065f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export function normalizeBrand(value: string): string {
  const normalized = normalizePersian(value).replace(/[-\s]/g, "");
  return Object.keys(brandLabels).find(brand => [brand, brandLabels[brand]].some(
    label => normalizePersian(label).replace(/[-\s]/g, "") === normalized,
  )) ?? value.trim();
}

/** Literal matching only, with equivalent Persian/Arabic glyphs on stored records. */
export function keywordPattern(value: string): string {
  return [...normalizePersian(value)].map(char => {
    if (char === "ی") return "[یيى]";
    if (char === "ک") return "[کك]";
    if (/\d/.test(char)) return `[${char}${"۰۱۲۳۴۵۶۷۸۹"[Number(char)]}${"٠١٢٣٤٥٦٧٨٩"[Number(char)]}]`;
    if (char === " ") return "[\\s\u200c-]*";
    return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("[\u200c\u0640]*");
}

function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("Invalid chat text");
  return value.trim();
}

export function parseChatRequest(value: unknown): ChatRequest {
  if (!isRecord(value) || typeof value.requestId !== "string" || !UUID_PATTERN.test(value.requestId)) throw new Error("Invalid request");
  const message = text(value.message, CHAT_MESSAGE_LIMIT);
  if (!Array.isArray(value.history) || value.history.length > CHAT_HISTORY_LIMIT) throw new Error("Invalid history");
  const history = value.history.map(item => {
    if (!isRecord(item) || (item.role !== "user" && item.role !== "assistant")) throw new Error("Invalid role");
    return { role: item.role as "user" | "assistant", content: text(item.content, 1600) };
  });
  const productSlug = value.productSlug === undefined ? undefined : text(value.productSlug, 180);
  let productIds: string[] | undefined;
  if (value.productIds !== undefined) {
    if (!Array.isArray(value.productIds) || value.productIds.length > 3
      || !value.productIds.every(id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id))) throw new Error("Invalid product context");
    productIds = [...new Set(value.productIds as string[])];
  }
  return { requestId: value.requestId, message, history, productSlug, productIds };
}

export function parseModelJson(content: string): unknown {
  return JSON.parse(content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
}

export function parseDecision(value: unknown, categories: ReadonlySet<string>): ChatDecision {
  if (!isRecord(value)) throw new Error("Invalid decision");
  if (value.kind === "reply") return { kind: "reply", answer: text(value.answer, 1600) };
  if (value.kind !== "search" || !isRecord(value.filters)) throw new Error("Invalid decision");
  const f = value.filters;
  const optionalText = (key: string, max = 80) => f[key] == null ? null : text(f[key], max);
  const number = (key: string, max: number) => {
    if (f[key] == null) return null;
    if (typeof f[key] !== "number" || !Number.isFinite(f[key]) || f[key] < 0 || f[key] > max) throw new Error("Invalid number");
    return f[key];
  };
  const list = (key: string, limit: number) => {
    if (f[key] == null) return [];
    if (!Array.isArray(f[key]) || f[key].length > limit) throw new Error("Invalid list");
    return f[key].map(item => text(item, 60));
  };
  const category = optionalText("category", 180);
  if (category && !categories.has(category)) throw new Error("Unknown category");
  const filters: ShoppingFilters = {
    category, brands: list("brands", 4).map(normalizeBrand), keywords: list("keywords", 4),
    minPrice: number("minPrice", 1e12), maxPrice: number("maxPrice", 1e12),
    minRam: number("minRam", 2048), maxRam: number("maxRam", 2048),
    cpu: optionalText("cpu"), gpu: optionalText("gpu"), storage: optionalText("storage"),
    minScreen: number("minScreen", 200), maxScreen: number("maxScreen", 200),
  };
  for (const [min, max] of [[filters.minPrice, filters.maxPrice], [filters.minRam, filters.maxRam], [filters.minScreen, filters.maxScreen]]) {
    if (min !== null && max !== null && min > max) throw new Error("Invalid range");
  }
  return { kind: "search", filters, intent: text(value.intent, 500),
    purpose: value.purpose == null ? null : text(value.purpose, 160), budgetFlexible: value.budgetFlexible === true };
}

export function parseSelection(value: unknown, ids: ReadonlySet<string>) {
  if (!isRecord(value) || !Array.isArray(value.products) || value.products.length > 3) throw new Error("Invalid selection");
  const seen = new Set<string>();
  const products = value.products.map(item => {
    if (!isRecord(item) || typeof item.id !== "string" || !ids.has(item.id) || seen.has(item.id)) throw new Error("Unknown product");
    seen.add(item.id);
    return { id: item.id, reason: text(item.reason, 250) };
  });
  return { answer: text(value.answer, 1600), products };
}

export function isChatResponse(value: unknown): value is ChatResponse {
  return isRecord(value) && typeof value.answer === "string" && value.answer.length <= 1600
    && ["ok", "unavailable", "budget", "limited"].includes(String(value.status))
    && Array.isArray(value.products) && value.products.length <= 3 && value.products.every(p =>
      isRecord(p) && ["id", "slug", "name", "image", "reason"].every(k => typeof p[k] === "string")
      && typeof p.price === "number" && Number.isFinite(p.price) && p.price >= 0
      && Array.isArray(p.specs) && p.specs.every(s => typeof s === "string"));
}
