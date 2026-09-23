import assert from "node:assert/strict";
import { test } from "node:test";
import { productionConfigErrors, isCheckoutEnabled } from "../src/lib/production-config";
import { issueSession, verifySession } from "../src/lib/session-token";
import { assertCheckoutEnabled, assertPaymentConfigured } from "../src/lib/checkout-availability";
import { readinessResponse } from "../src/lib/readiness";
import { databaseOptions } from "../src/lib/database-options";
import { GET as live } from "../src/app/api/health/live/route";
import { POST as requestPayment } from "../src/app/api/payment/request/route";
const config = {
  MONGODB_URI: "mongodb://127.0.0.1/test", APP_BASE_URL: "https://store.test", DEPLOYMENT_ENV: "production",
  AUTH_SECRET: "a".repeat(40), ADMIN_PASSWORD: "b".repeat(20), CRON_SECRET: "c".repeat(40),
  LIARA_ENDPOINT: "https://storage.test", LIARA_BUCKET_NAME: "images", LIARA_ACCESS_KEY: "access", LIARA_SECRET_KEY: "secret",
};
test("production validation redacts values and permits a full preview without a merchant", () => {
  assert.deepEqual(productionConfigErrors(config), []);
  assert.equal(isCheckoutEnabled(config), true);
  assert.ok(productionConfigErrors({ ...config, AUTH_SECRET: "hidden" }).some(x => x.startsWith("AUTH_SECRET:")));
  assert.ok(!productionConfigErrors({ ...config, AUTH_SECRET: "hidden" }).join().includes("hidden"));
  for (const origin of ["http://store.test", "https://store.test/path", "https://user:secret@store.test", "https://localhost"]) {
    assert.ok(productionConfigErrors({ ...config, APP_BASE_URL: origin }).some(x => x.startsWith("APP_BASE_URL:")));
  }
});

test("deployment preflight catches invalid blog provider and database pool settings without exposing values", () => {
  const enabled = { ...config, BLOG_AI_ENABLED: "true", GAPGPT_API_KEY: "private-provider-key" };
  assert.deepEqual(productionConfigErrors(enabled), []);
  for (const [key, value] of [["BLOG_AI_MODEL", "private invalid model"], ["GAPGPT_BASE_URL", "https://private-provider.invalid/v1"],
    ["MONGODB_MAX_POOL_SIZE", "101"], ["MONGODB_MAX_POOL_SIZE", "0"], ["MONGODB_MAX_POOL_SIZE", "1.5"]]) {
    const errors = productionConfigErrors({ ...enabled, [key]: value });
    assert.ok(errors.some((error) => error.startsWith(`${key}:`)));
    assert.ok(!errors.join().includes("private"));
  }
  assert.equal(databaseOptions({}).maxPoolSize, 20);
  assert.equal(databaseOptions({ MONGODB_MAX_POOL_SIZE: "40" }).maxPoolSize, 40);
  assert.equal(databaseOptions({}).minPoolSize, 0);
  assert.ok(databaseOptions({}).maxIdleTimeMS > 0);
  assert.ok(databaseOptions({}).waitQueueTimeoutMS > 0);
  assert.deepEqual(productionConfigErrors({ ...config, BLOG_AI_ENABLED: "false", BLOG_AI_MODEL: "not configured yet" }), []);
});
test("live checkout requires a live gateway and support contact, without courier credentials", () => {
  const errors = productionConfigErrors({ ...config, CHECKOUT_ENABLED: "true", ZARINPAL_MERCHANT_ID: "configured-merchant", ZARINPAL_SANDBOX: "true" });
  for (const key of ["ZARINPAL_SANDBOX", "SUPPORT_PHONE"]) assert.ok(errors.some(x => x.startsWith(key)));
  assert.deepEqual(productionConfigErrors({ ...config, CHECKOUT_ENABLED: "true",
    ZARINPAL_MERCHANT_ID: "configured-merchant", ZARINPAL_SANDBOX: "false", SUPPORT_PHONE: "09123456789" }), []);
});
test("sessions reject tampering, old tokens, wrong purpose/key, future issuance and replay after expiry", () => {
  const key = "test-secret", now = 1_000_000;
  const token = issueSession("abc", "user", 60, key, now);
  assert.equal(verifySession(token, "user", 60, key, now), "abc");
  assert.equal(verifySession(token, "user", 60, key, now + 60_000), null);
  assert.equal(verifySession(token, "user", 60, key, now - 1000), null);
  assert.equal(verifySession(token, "admin", 60, key, now), null);
  assert.equal(verifySession(token, "user", 60, "rotated", now), null);
  assert.equal(verifySession(token + ".extra", "user", 60, key, now), null);
  assert.equal(verifySession("legacy.sha256.hash", "user", 60, key, now), null);
  assert.equal(verifySession(issueSession("abc", "user", 3600, key, now), "user", 60, key, now), null);
});
test("closed checkout rejects malformed API requests before DB access; health does not reveal errors", async () => {
  const before = { ...process.env };
  try {
    process.env.CHECKOUT_ENABLED = "false";
    delete process.env.MONGODB_URI;
    delete process.env.ZARINPAL_MERCHANT_ID;
    assert.throws(assertCheckoutEnabled, /ثبت سفارش/);
    const response = await requestPayment(new Request("http://localhost/api/payment/request", { method: "POST", body: "invalid" }));
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /ثبت سفارش/);
    process.env.CHECKOUT_ENABLED = "true";
    assert.doesNotThrow(assertCheckoutEnabled);
    const invalid = await requestPayment(new Request("http://localhost/api/payment/request", { method: "POST", body: "{}" }));
    assert.equal(invalid.status, 400);
    assert.throws(assertPaymentConfigured, /پرداخت آنلاین هنوز فعال نشده/);
    const payment = await requestPayment(new Request("http://localhost/api/payment/request", {
      method: "POST", body: JSON.stringify({ address: { city: "لامرد" }, items: [{ productId: "fixture", quantity: 1 }] }),
    }));
    assert.equal(payment.status, 503);
    assert.match((await payment.json()).error, /پرداخت آنلاین هنوز فعال نشده/);
    process.env.ZARINPAL_MERCHANT_ID = "configured-merchant";
    assert.doesNotThrow(assertPaymentConfigured);
    delete process.env.ZARINPAL_MERCHANT_ID;
    delete process.env.CHECKOUT_ENABLED;
    assert.equal(live().status, 200);
    assert.equal(live().headers.get("cache-control"), "no-store");
    let pinged = false;
    const notConfigured = await readinessResponse(async () => { pinged = true; });
    assert.equal(notConfigured.status, 503); assert.equal(pinged, false);
    Object.assign(process.env, config);
    for (const key of ["CHAT_ENABLED", "BLOG_AI_ENABLED", "AUTH_TRUSTED_IP_HEADER", "LIARA_PUBLIC_BASE_URL"]) delete process.env[key];
    assert.equal((await readinessResponse(async () => {})).status, 200);
    const failed = await readinessResponse(async () => { throw new Error("database-password"); });
    assert.equal(failed.status, 503);
    assert.deepEqual(await failed.json(), { status: "unavailable" });
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  }
});

test("maintenance commands require an explicit matching environment and preserve command arguments", async () => {
  const { loadOperationalEnvironment } = await import("../scripts/lib/operational-env");
  const before = { ...process.env }, argv = process.argv;
  try {
    process.argv = ["node", "maintenance.ts"];
    assert.throws(loadOperationalEnvironment, /Select --env/);
    process.argv = ["node", "maintenance.ts", "--env=production"];
    process.env.DEPLOYMENT_ENV = "staging";
    assert.throws(loadOperationalEnvironment, /must match/);
    process.argv = ["node", "maintenance.ts", "--env=production", "list"];
    process.env.DEPLOYMENT_ENV = "production";
    process.env.MONGODB_URI = "mongodb://127.0.0.1/fixture_test";
    assert.equal(loadOperationalEnvironment(), "production");
    assert.deepEqual(process.argv.slice(2), ["list"]);
  } finally {
    process.argv = argv;
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  }
});


test("merchant absence leaves chat and blog AI available with their existing configuration", async () => {
  const { getChatConfig } = await import("../src/lib/chat/config");
  const { generationAvailable } = await import("../src/lib/blog/generation-provider");
  const before = { ...process.env };
  try {
    Object.assign(process.env, config, {
      CHAT_ENABLED: "true", BLOG_AI_ENABLED: "true", GAPGPT_API_KEY: "test-key",
      GAPGPT_BASE_URL: "https://api.gapgpt.app/v1", GAPGPT_MODEL: "gpt-4o-mini",
      CHAT_TOMAN_PER_USD: "100000", CHAT_MONTHLY_BUDGET_TOMAN: "300000",
    });
    delete process.env.ZARINPAL_MERCHANT_ID;
    assert.deepEqual(productionConfigErrors(), []);
    assert.ok(getChatConfig());
    assert.equal(generationAvailable(), true);
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  }
});
