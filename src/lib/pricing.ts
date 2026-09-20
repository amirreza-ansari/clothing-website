import "server-only";

import { connectDB } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { getCurrencyRates } from "@/lib/services/nerkh-api";
import { calculateDynamicPrice } from "@/lib/price-rounding";
export { calculateDynamicPrice } from "@/lib/price-rounding";
import type {
  ProductPricing,
  ProductPricingCurrency,
  ProductPricingMode,
} from "@/types/product";

export const DEFAULT_PRICING: ProductPricing = {
  mode: "fixed",
  currency: null,
  foreignPrice: 0,
  markupPercent: 0,
  roundingZeros: 0,
  fxRate: null,
  fxUpdatedAt: null,
};

interface PricingLike {
  mode?: unknown;
  currency?: unknown;
  foreignPrice?: unknown;
  markupPercent?: unknown;
  roundingZeros?: unknown;
  fxRate?: unknown;
  fxUpdatedAt?: unknown;
}

function toNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function serializePricing(pricing?: PricingLike | null): ProductPricing {
  if (!pricing || typeof pricing !== "object") return { ...DEFAULT_PRICING };

  const mode: ProductPricingMode = pricing.mode === "dynamic" ? "dynamic" : "fixed";
  const currency =
    pricing.currency === "USD" || pricing.currency === "AED" ? pricing.currency : null;
  const roundingZeros = toNumber(pricing.roundingZeros, 0);
  const fxUpdatedAt =
    pricing.fxUpdatedAt instanceof Date
      ? pricing.fxUpdatedAt.toISOString()
      : typeof pricing.fxUpdatedAt === "string"
        ? pricing.fxUpdatedAt
        : null;

  return {
    mode,
    currency,
    foreignPrice: toNumber(pricing.foreignPrice, 0),
    markupPercent: toNumber(pricing.markupPercent, 0),
    roundingZeros: Number.isInteger(roundingZeros) && roundingZeros >= 0 && roundingZeros <= 5
      ? roundingZeros : 0,
    fxRate: pricing.fxRate == null ? null : toNumber(pricing.fxRate, 0),
    fxUpdatedAt,
  };
}

interface UpdateOptions {
  forceRefresh?: boolean;
}

interface RefreshSummary {
  refreshed: number;
  rates: Partial<Record<ProductPricingCurrency, number>>;
  fetchedAt: Date | null;
}

async function updateProductsWithRates(
  rates: Partial<Record<ProductPricingCurrency, number>>,
  fetchedAt: Date,
): Promise<RefreshSummary> {
  const dynamicProducts = await ProductModel.find({ "pricing.mode": "dynamic" })
    .select("pricing")
    .lean();

  const operations = dynamicProducts.flatMap((product) => {
    const pricing = product.pricing;
    const currency: ProductPricingCurrency | null =
      pricing?.currency === "USD" || pricing?.currency === "AED"
        ? pricing.currency
        : null;
    const rate = currency ? rates[currency] : undefined;
    const foreignPrice = toNumber(pricing?.foreignPrice, 0);
    const markupPercent = toNumber(pricing?.markupPercent, 0);

    if (!currency || !rate || foreignPrice <= 0) return [];

    const price = calculateDynamicPrice(foreignPrice, rate, markupPercent, serializePricing(pricing).roundingZeros);

    return [
      {
        updateOne: {
          filter: { _id: product._id },
          update: {
            $set: {
              price,
              "pricing.fxRate": rate,
              "pricing.fxUpdatedAt": fetchedAt,
            },
          },
        },
      },
    ];
  });

  if (operations.length > 0) {
    await ProductModel.bulkWrite(operations);
  }

  return {
    refreshed: operations.length,
    rates,
    fetchedAt,
  };
}

/**
 * Recalculates every dynamic product from the current nerkh-api.ir rates.
 * Used by the admin refresh endpoint, the cron endpoint, and on stale reads.
 */
export async function refreshDynamicProductPrices(
  options: UpdateOptions = {},
): Promise<RefreshSummary> {
  await connectDB();

  const hasDynamicProducts = await ProductModel.exists({ "pricing.mode": "dynamic" });
  if (!hasDynamicProducts) {
    return { refreshed: 0, rates: {}, fetchedAt: null };
  }

  const { rates, fetchedAt } = await getCurrencyRates({
    forceRefresh: options.forceRefresh,
  });

  return updateProductsWithRates(rates, fetchedAt);
}

/**
 * Refreshes dynamic products only when the shared FX cache has expired.
 * This lets catalog reads stay current without calling the API on every request.
 */
export async function ensureFreshDynamicProductPrices(): Promise<void> {
  await connectDB();

  try {
    const hasDynamicProducts = await ProductModel.exists({ "pricing.mode": "dynamic" });
    if (!hasDynamicProducts) return;

    const { fromCache } = await getCurrencyRates();
    if (fromCache) return;

    await refreshDynamicProductPrices();
  } catch (error) {
    console.warn("Dynamic pricing refresh skipped; serving stored prices.", error);
  }
}
