import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { getCurrencyRates, NERKH_DEFAULT_REFRESH_MS } from "../src/lib/services/nerkh-api";
import { resolveChatBillingConfig } from "../src/lib/chat/exchange-rate";
import { callChatModel } from "../src/lib/chat/provider";
import { ChatFailure } from "../src/lib/chat/budget";
import { costMilli, type ChatConfig } from "../src/lib/chat/config";

const originalFetch = globalThis.fetch;
const originalCode = process.env.NERKH_API_CODE;
const originalRateUnit = process.env.NERKH_API_RATE_UNIT;
const config: ChatConfig = { apiKey: "fixture", baseUrl: "https://api.gapgpt.app/v1", model: "gpt-4o-mini", secret: "s".repeat(32),
  inputUsd: 0.15, outputUsd: 0.6, tomanPerUsd: null, fxMarginPercent: 10, budgetMilli: 300000000, ipHeader: null };

beforeEach(() => {
  process.env.NERKH_API_CODE = "test-only";
  process.env.NERKH_API_RATE_UNIT = "rial";
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalCode === undefined) delete process.env.NERKH_API_CODE;
  else process.env.NERKH_API_CODE = originalCode;
  if (originalRateUnit === undefined) delete process.env.NERKH_API_RATE_UNIT;
  else process.env.NERKH_API_RATE_UNIT = originalRateUnit;
});

test("chat reuses the catalog's cached USD rate, adds the buffer, and rounds upward", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({ data: { prices: { USD: { current: "۱٬۰۰۰٬۰۰۰.۵" } } } });
  };
  await getCurrencyRates({ forceRefresh: true });
  const resolved = await Promise.all(Array.from({ length: 5 }, () => resolveChatBillingConfig(config)));
  assert.equal(calls, 1);
  assert.ok(resolved.every(c => c.tomanPerUsd === 110001));
  assert.equal(costMilli(3000, 500, resolved[0]), 82501);
  assert.equal(config.tomanPerUsd, null, "Must not mutate the unresolved config");
});

test("manual all-in rate takes precedence, even during a Nerkh outage", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error("offline"); };
  const resolved = await resolveChatBillingConfig({ ...config, tomanPerUsd: 120000 });
  assert.equal(resolved.tomanPerUsd, 120000, "Do not double-apply the margin");
  assert.equal(calls, 0);
});

test("zero margin uses the normalized live USD quote without another conversion", async () => {
  globalThis.fetch = async () => Response.json({ prices: { USD: 1000000 } });
  await getCurrencyRates({ forceRefresh: true });
  assert.equal((await resolveChatBillingConfig({ ...config, fxMarginPercent: 0 })).tomanPerUsd, 100000);
});

test("normalizes nerkh rial quotes to toman quotes once", async () => {
  globalThis.fetch = async () => Response.json({ prices: { AED: 630000 } });
  const { rates } = await getCurrencyRates({ forceRefresh: true });
  assert.equal(rates.AED, 63000);
});

test("an AED-only response cannot enable a paid USD-billed request", async () => {
  let modelCalls = 0;
  globalThis.fetch = async url => {
    if (String(url).includes("/chat/completions")) modelCalls++;
    return Response.json({ prices: { AED: 30000 } });
  };
  await getCurrencyRates({ forceRefresh: true });
  await assert.rejects(callChatModel(config, [{ role: "user", content: "سلام" }], 400, v => v), ChatFailure);
  assert.equal(modelCalls, 0);
});

test("failed refresh never reuses an expired quote or sends a model request", async t => {
  globalThis.fetch = async () => Response.json({ prices: { USD: 100000 } });
  const { fetchedAt } = await getCurrencyRates({ forceRefresh: true });
  t.mock.method(Date, "now", () => fetchedAt.getTime() + NERKH_DEFAULT_REFRESH_MS + 1);
  let modelCalls = 0;
  let rateCalls = 0;
  globalThis.fetch = async url => {
    if (String(url).includes("/chat/completions")) modelCalls++;
    else rateCalls++;
    throw new Error("private Nerkh transport details");
  };
  await assert.rejects(callChatModel(config, [{ role: "user", content: "سلام" }], 400, v => v), error =>
    error instanceof ChatFailure && error.message === "unavailable");
  assert.equal(modelCalls, 0);
  assert.equal(rateCalls, 1);
});
