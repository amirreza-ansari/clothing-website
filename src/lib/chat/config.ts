import "server-only";

export interface ChatConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  secret: string;
  inputUsd: number;
  outputUsd: number;
  /** Null selects the shared live Nerkh USD rate; a number is an all-in override. */
  tomanPerUsd: number | null;
  fxMarginPercent: number;
  budgetMilli: number;
  ipHeader: string | null;
}

export function getChatConfig(): ChatConfig | null {
  if (process.env.CHAT_ENABLED !== "true") return null;
  const apiKey = process.env.GAPGPT_API_KEY;
  const secret = process.env.CHAT_SESSION_SECRET || process.env.AUTH_SECRET;
  const baseUrl = (process.env.GAPGPT_BASE_URL || "https://api.gapgpt.app/v1").replace(/\/$/, "");
  const model = process.env.GAPGPT_MODEL || "gpt-4o-mini";
  const inputUsd = Number(process.env.CHAT_INPUT_USD_PER_MILLION || "0.15");
  const outputUsd = Number(process.env.CHAT_OUTPUT_USD_PER_MILLION || "0.60");
  const manualRate = process.env.CHAT_TOMAN_PER_USD?.trim();
  const tomanPerUsd = manualRate ? Number(manualRate) : null;
  const fxMarginPercent = Number(process.env.CHAT_FX_MARGIN_PERCENT?.trim() || "10");
  const budget = Number(process.env.CHAT_MONTHLY_BUDGET_TOMAN || "300000");
  if (!apiKey || !secret || secret.length < 32 || !process.env.MONGODB_URI) return null;
  // Only the verified non-reasoning family; changing models requires a billing review.
  if (!["gpt-4o-mini", "gpt-4o-mini-2024-07-18"].includes(model)) return null;
  if (!["https://api.gapgpt.app/v1", "https://api.gapapi.com/v1"].includes(baseUrl)) return null;
  if (![inputUsd, outputUsd, budget].every(n => Number.isFinite(n) && n > 0)) return null;
  if (tomanPerUsd !== null && (!Number.isFinite(tomanPerUsd) || tomanPerUsd <= 0)) return null;
  if (tomanPerUsd === null && !process.env.NERKH_API_CODE?.trim()) return null;
  if (!Number.isFinite(fxMarginPercent) || fxMarginPercent < 0 || fxMarginPercent > 100) return null;
  if (!Number.isSafeInteger(budget * 1000) || budget > 300000) return null;
  const ipHeader = process.env.CHAT_TRUSTED_IP_HEADER?.toLowerCase() || null;
  if (ipHeader && !["x-real-ip", "x-forwarded-for"].includes(ipHeader)) return null;
  return { apiKey, secret, baseUrl, model, inputUsd, outputUsd, tomanPerUsd, fxMarginPercent, budgetMilli: budget * 1000, ipHeader };
}

export function tehranPeriod(date = new Date(), day = false): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", calendar: "gregory", year: "numeric", month: "2-digit", ...(day ? { day: "2-digit" } : {}),
  }).formatToParts(date).filter(p => ["year", "month", ...(day ? ["day"] : [])].includes(p.type))
    .sort((a, b) => ["year", "month", "day"].indexOf(a.type) - ["year", "month", "day"].indexOf(b.type))
    .map(p => p.value).join("-");
}

export function costMilli(input: number, output: number, config: Pick<ChatConfig, "inputUsd" | "outputUsd"> & { tomanPerUsd: number }): number {
  const cost = Math.ceil((input * config.inputUsd + output * config.outputUsd) * config.tomanPerUsd / 1000);
  if (!Number.isSafeInteger(cost) || cost < 0) throw new Error("Invalid cost");
  return cost;
}
