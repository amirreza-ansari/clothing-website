import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { requestZarinPalPayment, verifyZarinPalPayment, ZarinPalGatewayError } from "../src/lib/zarinpal";

const realFetch = globalThis.fetch;
const originalEnv = { ...process.env };
const request = { amount: 12500, callbackUrl: "https://shop.example/api/payment/callback", description: "آزمایش پرداخت", mobile: "09123456789", email: "sandbox@example.com" };

beforeEach(() => {
  process.env.ZARINPAL_MERCHANT_ID = "test-only-merchant";
  process.env.ZARINPAL_SANDBOX = "true";
});
afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...originalEnv };
});

test("request preserves gateway rejection codes on HTTP 200, 400 and 422 without leaking the merchant", async () => {
  for (const status of [200, 400, 422]) {
    globalThis.fetch = async () => Response.json({ data: [], errors: { code: -9, message: "Invalid test-only-merchant" } }, { status });
    await assert.rejects(requestZarinPalPayment(request), (error: unknown) => {
      assert.ok(error instanceof ZarinPalGatewayError);
      assert.equal(error.code, -9);
      assert.equal(error.message, "Invalid [redacted]");
      return true;
    });
  }
});

test("unpaid verification retains the provider code on HTTP 400 instead of becoming an outage", async () => {
  globalThis.fetch = async () => Response.json({ data: [], errors: { code: -51, message: "Unpaid" } }, { status: 400 });
  const result = await verifyZarinPalPayment({ amount: 12500, authority: "unpaid-authority" });
  assert.equal(result.ok, false);
  assert.equal(result.code, -51);
  assert.equal(result.refId, null);
});

test("outages, rate limits and malformed responses never confirm payment", async () => {
  for (const status of [429, 500, 503]) {
    globalThis.fetch = async () => Response.json({ errors: { code: -51 } }, { status });
    await assert.rejects(verifyZarinPalPayment({ amount: 12500, authority: "unpaid" }), ZarinPalGatewayError);
  }
  for (const response of [null, [], { data: { code: 100, authority: 123 } }]) {
    globalThis.fetch = async () => Response.json(response);
    await assert.rejects(requestZarinPalPayment(request), ZarinPalGatewayError);
  }
  globalThis.fetch = async () => new Response("<html>Unavailable</html>", { status: 502 });
  await assert.rejects(requestZarinPalPayment(request), ZarinPalGatewayError);
});

test("live requests and verification use the same Rial amount and accept receipts only for 100/101", async () => {
  process.env.ZARINPAL_SANDBOX = "false";
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), "https://payment.zarinpal.com/pg/v4/payment/request.json");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.amount, 125000);
    assert.equal(body.callback_url, request.callbackUrl);
    assert.deepEqual(body.metadata, { mobile: request.mobile, email: request.email });
    return Response.json({ data: { code: 100, authority: "live-authority" }, errors: [] });
  };
  const payment = await requestZarinPalPayment(request);
  assert.equal(payment.paymentUrl, "https://payment.zarinpal.com/pg/StartPay/live-authority");
  for (const code of [100, 101]) {
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), "https://payment.zarinpal.com/pg/v4/payment/verify.json");
      const body = JSON.parse(String(init?.body));
      assert.equal(body.amount, 125000);
      assert.equal(body.authority, payment.authority);
      return Response.json({ data: { code, ref_id: 123456 }, errors: [] });
    };
    const result = await verifyZarinPalPayment({ amount: request.amount, authority: payment.authority });
    assert.equal(result.ok, true);
    assert.equal(result.alreadyVerified, code === 101);
    assert.equal(result.refId, "123456");
  }
});

test("sandbox omits optional contacts that break its hosted payment page", async () => {
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.metadata, undefined);
    return Response.json({ data: { code: 100, authority: "sandbox-authority" } });
  };
  const payment = await requestZarinPalPayment(request);
  assert.equal(payment.paymentUrl, "https://sandbox.zarinpal.com/pg/StartPay/sandbox-authority");
});
