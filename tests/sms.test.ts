import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { sendTemplateSms } from "../src/lib/kavenegar";
import { normalizeMobileNumber } from "../src/lib/mobile";
import { smsPayload } from "../src/lib/sms";

test("SMS authentication normalizes Iranian mobile formats", () => {
  assert.equal(normalizeMobileNumber("۰۹۱۲۳۴۵۶۷۸۹"), "09123456789");
  assert.equal(normalizeMobileNumber("+989123456789"), "09123456789");
  assert.equal(normalizeMobileNumber("00989123456789"), "09123456789");
});

test("order SMS payloads use the recipient snapshot and stable template tokens", () => {
  process.env.KAVENEGAR_ORDER_PAID_TEMPLATE = "order-paid";
  const order = { _id: new Types.ObjectId("507f1f77bcf86cd799439011"), address: { receiverPhone: "09123456789" }, totalAmount: 12500000, trackingCode: "TRK-123" };
  assert.deepEqual(smsPayload("paid", order), { kind: "paid", receptor: "09123456789", template: "order-paid", token: "99439011", token2: "۱۲٬۵۰۰٬۰۰۰ تومان" });
  assert.equal(smsPayload("shipped", order).token2, "TRK-123");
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
