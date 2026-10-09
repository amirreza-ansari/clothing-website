import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { KavenegarError, sendTemplateSms } from "../src/lib/kavenegar";
import { normalizeMobileNumber, normalizeOtpCode } from "../src/lib/mobile";
import { smsPayload } from "../src/lib/sms";

test("SMS authentication normalizes Iranian mobile formats", () => {
  assert.equal(normalizeMobileNumber("۰۹۱۲۳۴۵۶۷۸۹"), "09123456789");
  assert.equal(normalizeMobileNumber("+989123456789"), "09123456789");
  assert.equal(normalizeMobileNumber("00989123456789"), "09123456789");
});

test("order SMS payloads use the recipient snapshot and stable template tokens", () => {
  process.env.KAVENEGAR_ORDER_PAID_TEMPLATE = "order-paid";
  const order = { _id: new Types.ObjectId("507f1f77bcf86cd799439011"), address: { receiverPhone: "09123456789" }, totalAmount: 12500000, trackingCode: "TRK-123" };
  assert.deepEqual(smsPayload("paid", order), { kind: "paid", receptor: "09123456789", template: "order-paid", token: "99439011", token2: "12500000" });
  assert.equal(smsPayload("shipped", order).token2, "TRK-123");
});

test("OTP input accepts Persian and Arabic digits without silently truncating invalid codes", () => {
  assert.equal(normalizeOtpCode("۱۲۳۴۵۶"), "123456");
  assert.equal(normalizeOtpCode("١٢٣٤٥٦"), "123456");
  assert.equal(normalizeOtpCode("\u200f۱۲۳ ۴۵۶\u200e"), "123456");
  assert.equal(normalizeOtpCode("1234567"), "1234567");
  assert.equal(normalizeOtpCode("123abc456"), "123abc456");
});

test("Kavenegar rejects failed, malformed and undeliverable responses and redacts transport errors", async (t) => {
  const key = process.env.KAVENEGAR_API_KEY;
  process.env.KAVENEGAR_API_KEY = "private-test-key";
  try {
    for (const payload of [null, {}, { return: { status: 424 } }, { return: { status: 200 }, entries: [] }, { return: { status: 200 }, entries: [{}] }, { return: { status: 200 }, entries: [{ messageid: 11, status: 6 }] }]) {
      const mock = t.mock.method(globalThis, "fetch", async () => Response.json(payload));
      await assert.rejects(sendTemplateSms({ receptor: "09123456789", template: "login", token: "123456" }), KavenegarError);
      mock.mock.restore();
    }
    t.mock.method(globalThis, "fetch", async () => { throw new Error("https://api.kavenegar.com/private-test-key phone 09123456789 code 123456"); });
    await assert.rejects(sendTemplateSms({ receptor: "09123456789", template: "login", token: "123456" }), (error: unknown) => {
      assert.ok(error instanceof KavenegarError);
      assert.equal(error.status, "network");
      assert.doesNotMatch(error.message, /private-test-key|09123456789|123456/);
      return true;
    });
  } finally { if (key === undefined) delete process.env.KAVENEGAR_API_KEY; else process.env.KAVENEGAR_API_KEY = key; }
});

test("Kavenegar adapter posts form data and returns provider message id", async () => {
  const previousFetch = globalThis.fetch;
  const previousKey = process.env.KAVENEGAR_API_KEY;
  process.env.KAVENEGAR_API_KEY = "test-key";
  let request: Request | undefined;
  globalThis.fetch = async (input, init) => {
    request = new Request(String(input), init);
    return Response.json({ return: { status: 200 }, entries: [{ messageid: 77, status: 1, statustext: "ارسال شد" }] });
  };
  try {
    const result = await sendTemplateSms({ receptor: "09123456789", template: "login", token: "123456" });
    assert.equal(result.messageId, "77");
    assert.match(request!.url, /\/test-key\/verify\/lookup\.json$/);
    assert.match(await request!.text(), /receptor=09123456789/);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.KAVENEGAR_API_KEY;
    else process.env.KAVENEGAR_API_KEY = previousKey;
  }
});
