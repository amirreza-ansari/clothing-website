import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { requestZarinPalPayment, verifyZarinPalPayment, ZarinPalGatewayError, zarinPalCustomerMessage } from "../src/lib/zarinpal";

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
      assert.equal(error.httpStatus, status);
      assert.equal(error.message, "Invalid [redacted]");
      return true;
    });
  }
});

test("IP rejection retains the provider evidence but customers receive no server IP or merchant", async () => {
  globalThis.fetch = async () => Response.json({ data: [], errors: {
    code: -10, message: "Terminal ip not valid. Request ip: 192.0.2.1 test-only-merchant",
  } }, { status: 422 });
  await assert.rejects(requestZarinPalPayment(request), (error: unknown) => {
    assert.ok(error instanceof ZarinPalGatewayError);
    assert.equal(error.code, -10);
    assert.equal(error.httpStatus, 422);
    assert.equal(error.message, "Terminal ip not valid. Request ip: 192.0.2.1 [redacted]");
    const message = zarinPalCustomerMessage(error);
    assert.match(message, /پشتیبانی/);
    assert.doesNotMatch(message, /192\.0\.2\.1|test-only-merchant|دوباره تلاش/);
    return true;
  });
});

test("production amount limit reports the real Toman ceiling without reducing the payable amount", async () => {
  process.env.ZARINPAL_SANDBOX = "false";
  globalThis.fetch = async (_url, init) => {
    assert.equal(JSON.parse(String(init?.body)).amount, 1_109_990_000);
    return Response.json({ data: [], errors: {
      code: -9, message: "The amount may not be greater than 1000000000",
    } }, { status: 422 });
  };
  await assert.rejects(requestZarinPalPayment({ ...request, amount: 110_999_000 }), (error: unknown) => {
    assert.ok(error instanceof ZarinPalGatewayError);
    assert.equal(error.code, -9);
    assert.equal(error.httpStatus, 422);
    const message = zarinPalCustomerMessage(error);
    assert.ok(message.includes((100_000_000).toLocaleString("fa-IR") + " تومان"));
    assert.match(message, /سقف مجاز درگاه/);
    assert.doesNotMatch(message, /ارتباط|دوباره تلاش/);
    return true;
  });
  // No permanent local cap: a higher amount must work if the provider accepts it.
  globalThis.fetch = async (_url, init) => {
    assert.equal(JSON.parse(String(init?.body)).amount, 1_109_990_000);
    return Response.json({ data: { code: 100, authority: "approved-higher-limit" } });
  };
  assert.equal((await requestZarinPalPayment({ ...request, amount: 110_999_000 })).authority, "approved-higher-limit");
});

test("other validation failures do not invent an amount limit", () => {
  for (const message of ["Invalid callback", "The amount may not be greater than Infinity", "The amount may not be greater than 999999999999999999999"]) {
    const result = zarinPalCustomerMessage(new ZarinPalGatewayError(message, -9, { httpStatus: 422 }));
    assert.doesNotMatch(result, /سقف|Infinity/);
  }
});

test("network diagnostics preserve DNS and timeout codes without logging raw sensitive causes", async () => {
  for (const [cause, expected] of [
    [new TypeError("secret URL", { cause: { code: "EAI_AGAIN", message: "merchant secret" } }), "EAI_AGAIN"],
    [new DOMException("secret URL", "TimeoutError"), "TIMEOUT"],
    [new TypeError("secret URL", { cause: { code: "secret URL" } }), null],
  ] as const) {
    globalThis.fetch = async () => { throw cause; };
    await assert.rejects(requestZarinPalPayment(request), (error: unknown) => {
      assert.ok(error instanceof ZarinPalGatewayError);
      assert.equal(error.transportCode, expected);
      assert.equal(error.httpStatus, null);
      assert.equal(error.message, "Gateway is unavailable.");
      assert.doesNotMatch(JSON.stringify(error), /secret/);
      assert.match(zarinPalCustomerMessage(error), /دوباره تلاش/);
      return true;
    });
  }
});

test("HTML gateway failures retain HTTP status and remain retryable", async () => {
  globalThis.fetch = async () => new Response("<html>Bad Gateway</html>", { status: 502 });
  await assert.rejects(requestZarinPalPayment(request), (error: unknown) => {
    assert.ok(error instanceof ZarinPalGatewayError);
    assert.equal(error.httpStatus, 502);
    assert.equal(error.message, "Invalid gateway response.");
    assert.match(zarinPalCustomerMessage(error), /دوباره تلاش/);
    return true;
  });
  assert.match(zarinPalCustomerMessage(new ZarinPalGatewayError("Rate limited", -10, { httpStatus: 429 })), /دوباره تلاش/);
  assert.match(zarinPalCustomerMessage(new ZarinPalGatewayError("Outage", -10, { httpStatus: 503 })), /دوباره تلاش/);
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
