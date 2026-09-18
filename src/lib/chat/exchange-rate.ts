import "server-only";
import { getCurrencyRates, NERKH_DEFAULT_REFRESH_MS } from "@/lib/services/nerkh-api";
import { ChatFailure } from "./budget";
import type { ChatConfig } from "./config";

/** Uses the same Toman-per-USD convention as the existing product-pricing service. */
export async function resolveChatBillingConfig(config: ChatConfig): Promise<ChatConfig & { tomanPerUsd: number }> {
  if (config.tomanPerUsd !== null) {
    if (!Number.isFinite(config.tomanPerUsd) || config.tomanPerUsd <= 0) throw new ChatFailure("unavailable");
    // The manual override already includes fees; do not add the automatic margin.
    return { ...config, tomanPerUsd: config.tomanPerUsd };
  }
  try {
    // Share both cache and in-flight fetches with catalog pricing. A longer catalog
    // refresh interval must not let chat account for spend with an old FX quote.
    const { rates, fetchedAt } = await getCurrencyRates({ maxAgeMs: NERKH_DEFAULT_REFRESH_MS });
    const usd = rates.USD;
    const age = Date.now() - fetchedAt.getTime();
    if (!usd || !Number.isFinite(usd) || usd <= 0 || !Number.isFinite(age) || age < 0 || age >= NERKH_DEFAULT_REFRESH_MS) {
      throw new ChatFailure("unavailable");
    }
    const tomanPerUsd = Math.ceil(usd * (100 + config.fxMarginPercent) / 100);
    if (!Number.isSafeInteger(tomanPerUsd) || tomanPerUsd <= 0) throw new ChatFailure("unavailable");
    return { ...config, tomanPerUsd };
  } catch {
    // No guessed/stale fallback and no provider request without a valid rate.
    // Hide transport errors, which can include the Nerkh key in its URL.
    throw new ChatFailure("unavailable");
  }
}
