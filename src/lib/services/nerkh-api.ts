import "server-only";

import type { ProductPricingCurrency } from "@/types/product";

export const NERKH_DEFAULT_BASE_URL = "https://nerkh-api.ir";
export const NERKH_DEFAULT_REFRESH_MS = 5 * 60 * 1000;

type CurrencyRates = Partial<Record<ProductPricingCurrency, number>>;

/**
 * nerkh-api publishes Iranian currency quotes in rials. The storefront stores
 * and displays every product price in tomans, so normalize the quote exactly
 * once while parsing the provider response.
 *
 * `NERKH_API_RATE_UNIT=toman` is available for a private/provider-compatible
 * endpoint that already returns toman quotes. The default remains `rial` so a
 * missing environment variable cannot silently reintroduce the tenfold error.
 */
export const NERKH_DEFAULT_RATE_UNIT = "rial" as const;

function normalizeRateToTomans(rate: number): number {
  const unit = process.env.NERKH_API_RATE_UNIT?.trim().toLowerCase() || NERKH_DEFAULT_RATE_UNIT;
  if (unit === "toman" || unit === "tomans") return rate;
  return rate / 10;
}

export interface CurrencyRatesResult {
  rates: CurrencyRates;
  fetchedAt: Date;
  fromCache: boolean;
}

interface FetchOptions {
  forceRefresh?: boolean;
  maxAgeMs?: number;
}

type RecordNode = Record<string, unknown>;

let rateCache: { fetchedAt: number; rates: CurrencyRates } | null = null;
let pendingFetch: Promise<CurrencyRatesResult> | null = null;

function isRecord(value: unknown): value is RecordNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const PERSIAN_DIGITS: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => PERSIAN_DIGITS[digit] ?? digit)
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

function parseAmount(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  if (typeof value !== "string") return null;

  const normalized = normalizeDigits(value)
    .replace(/٬/g, "")
    .replace(/[,\s]/g, "")
    .replace(/[^\d.]/g, "");
  const amount = Number(normalized);

  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function parseRateEntry(entry: unknown): number | null {
  if (typeof entry === "number" || typeof entry === "string") {
    return parseAmount(entry);
  }

  if (!isRecord(entry)) return null;

  const candidateKeys = [
    "current",
    "price",
    "value",
    "rate",
    "sell",
    "buy",
    "today",
    "current_price",
    "last_price",
  ] as const;

  for (const key of candidateKeys) {
    const parsed = parseAmount(entry[key]);
    if (parsed !== null) return parsed;
  }

  return null;
}

function findPricesContainer(value: unknown): RecordNode | null {
  if (!isRecord(value)) return null;

  if (isRecord(value.prices)) return value.prices;

  for (const nested of Object.values(value)) {
    const found = findPricesContainer(nested);
    if (found) return found;
  }

  return null;
}

function findCurrencyEntry(value: unknown, currency: ProductPricingCurrency): unknown {
  if (isRecord(value)) {
    if (currency in value) return value[currency];

    for (const nested of Object.values(value)) {
      const found = findCurrencyEntry(nested, currency);
      if (found !== undefined) return found;
    }
  }

  return undefined;
}

function extractRates(data: unknown): CurrencyRates {
  const container = findPricesContainer(data) ?? (isRecord(data) ? data : null);
  const rates: CurrencyRates = {};

  for (const currency of ["USD", "AED"] as const) {
    const entry = container?.[currency] ?? findCurrencyEntry(data, currency);
    const rate = parseRateEntry(entry);
    if (rate !== null) rates[currency] = normalizeRateToTomans(rate);
  }

  return rates;
}

function getRefreshInterval(): number {
  const configured = Number(process.env.DYNAMIC_PRICING_REFRESH_MS);
  return Number.isFinite(configured) && configured > 0
    ? configured
    : NERKH_DEFAULT_REFRESH_MS;
}

async function fetchLiveRates(): Promise<CurrencyRatesResult> {
  const apiCode = process.env.NERKH_API_CODE?.trim();
  if (!apiCode) {
    throw new Error("NERKH_API_CODE is not configured.");
  }

  const baseUrl = process.env.NERKH_API_BASE_URL?.replace(/\/+$/, "") ?? NERKH_DEFAULT_BASE_URL;
  const url = `${baseUrl}/api/${encodeURIComponent(apiCode)}/currency/`;

  const response = await fetch(url, {
    cache: "no-store",
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`nerkh-api.ir returned HTTP ${response.status}.`);
  }

  const data: unknown = await response.json();
  const rates = extractRates(data);

  if (!rates.USD && !rates.AED) {
    throw new Error("nerkh-api.ir response did not contain USD or AED rates.");
  }

  const fetchedAt = new Date();
  rateCache = { fetchedAt: fetchedAt.getTime(), rates };

  return { rates, fetchedAt, fromCache: false };
}

/**
 * Reads USD/AED from nerkh-api.ir with a short-lived in-memory cache.
 * The cache avoids exhausting the paid API quota when several dynamic
 * products are rendered together.
 */
export async function getCurrencyRates(options: FetchOptions = {}): Promise<CurrencyRatesResult> {
  const maxAgeMs = options.maxAgeMs ?? getRefreshInterval();

  if (
    !options.forceRefresh &&
    rateCache &&
    Date.now() - rateCache.fetchedAt < maxAgeMs
  ) {
    return {
      rates: rateCache.rates,
      fetchedAt: new Date(rateCache.fetchedAt),
      fromCache: true,
    };
  }

  if (pendingFetch) return pendingFetch;

  pendingFetch = fetchLiveRates();
  try {
    return await pendingFetch;
  } finally {
    pendingFetch = null;
  }
}
