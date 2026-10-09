import assert from "node:assert/strict";
import { before, after, beforeEach, test } from "node:test";
import mongoose from "mongoose";
import { localMongo } from "../helpers/local-mongo";
import { connectDB } from "../../src/lib/db";
import { issueOtp, consumeOtp } from "../../src/lib/otp";
import { OTP_TTL_MS } from "../../src/lib/otp-policy";
import { UserModel } from "../../src/models/User";
import { SmsNotificationModel } from "../../src/models/SmsNotification";
import { processSmsOutbox } from "../../src/lib/sms";

let mongo: Awaited<ReturnType<typeof localMongo>>;
const realFetch = globalThis.fetch;
const mobile = "09123456789";
let sent: string[] = [];
before(async () => {
  mongo = await localMongo();
  process.env.MONGODB_URI = mongo.uri;
  process.env.AUTH_SECRET = "otp-test-only-secret-with-enough-characters";
  process.env.KAVENEGAR_API_KEY = "test-key";
  process.env.KAVENEGAR_OTP_TEMPLATE = "otp-test";
  await connectDB(); await UserModel.createIndexes();
});
after(async () => { globalThis.fetch = realFetch; await mongoose.disconnect(); await mongo?.stop(); });
beforeEach(async () => {
  await UserModel.deleteMany({}); await SmsNotificationModel.deleteMany({}); sent = [];
  globalThis.fetch = async (_input, init) => {
    const data = new URLSearchParams(String(init?.body));
    assert.equal(data.get("type"), "sms");
    sent.push(data.get("token")!);
    return Response.json({ return: { status: 200 }, entries: [{ messageid: sent.length, status: 1 }] });
  };
});

test("sending stores only a hash, returns real deadlines, and consumes the code once", async () => {
  const result = await issueOtp(mobile);
  assert.ok("challenge" in result);
  const user = await UserModel.findOne({ mobileNumber: mobile }).select("+otpCode +otpExpiresAt").lean();
  assert.equal(user!.otpExpiresAt!.getTime(), result.challenge.expiresAt);
  assert.ok(result.challenge.expiresAt - result.challenge.serverNow <= OTP_TTL_MS);
  assert.match(user!.otpCode!, /^[a-f0-9]{64}$/); assert.notEqual(user!.otpCode, sent[0]);
  assert.ok("user" in await consumeOtp(mobile, sent[0]));
  assert.ok("error" in await consumeOtp(mobile, sent[0]));
});

test("wrong codes never authenticate; five attempts lock out the correct code", async () => {
  await issueOtp(mobile);
  for (let i = 0; i < 5; i++) assert.ok("error" in await consumeOtp(mobile, "000000"));
  assert.ok("error" in await consumeOtp(mobile, sent[0]));
  assert.equal((await UserModel.findOne({ mobileNumber: mobile }).select("+otpAttempts").lean())!.otpAttempts, 5);
});

test("expiry is enforced on the server", async () => {
  await issueOtp(mobile);
  await UserModel.updateOne({ mobileNumber: mobile }, { $set: { otpExpiresAt: new Date(Date.now() - 1) } });
  const result = await consumeOtp(mobile, sent[0]);
  assert.ok("error" in result && result.codeExpired);
});

test("resending is atomic across concurrent requests and replaces the old code after cooldown", async () => {
  const results = await Promise.all(Array.from({ length: 6 }, () => issueOtp(mobile)));
  assert.equal(sent.length, 1); assert.equal(await UserModel.countDocuments(), 1);
  for (const result of results) assert.ok("challenge" in result);
  await UserModel.updateOne({ mobileNumber: mobile }, { $set: { otpResendAt: new Date(0) } });
  await issueOtp(mobile);
  assert.equal(sent.length, 2);
  if (sent[0] !== sent[1]) assert.ok("error" in await consumeOtp(mobile, sent[0]));
  assert.ok("user" in await consumeOtp(mobile, sent[1]));
});

test("simultaneous valid submissions create only one successful verification", async () => {
  await issueOtp(mobile);
  const results = await Promise.all(Array.from({ length: 8 }, () => consumeOtp(mobile, sent[0])));
  assert.equal(results.filter((result) => "user" in result).length, 1);
});

test("concurrent incorrect submissions cannot exceed the attempt limit", async () => {
  await issueOtp(mobile);
  await Promise.all(Array.from({ length: 12 }, () => consumeOtp(mobile, "000000")));
  assert.equal((await UserModel.findOne({ mobileNumber: mobile }).select("+otpAttempts").lean())!.otpAttempts, 5);
  assert.ok("error" in await consumeOtp(mobile, sent[0]));
});

test("blocked accounts cannot receive or consume a code", async () => {
  await UserModel.create({ mobileNumber: mobile, name: "مسدود", isBlocked: true });
  assert.ok("error" in await issueOtp(mobile)); assert.equal(sent.length, 0);
  await UserModel.updateOne({ mobileNumber: mobile }, { $set: { isBlocked: false } });
  await issueOtp(mobile);
  await UserModel.updateOne({ mobileNumber: mobile }, { $set: { isBlocked: true } });
  assert.ok("error" in await consumeOtp(mobile, sent[0]));
});

test("provider failures clear unusable codes and permit a retry", async () => {
  globalThis.fetch = async () => Response.json({ return: { status: 424 }, entries: null });
  await assert.rejects(issueOtp(mobile));
  const user = await UserModel.findOne({ mobileNumber: mobile }).select("+otpCode +otpResendAt").lean();
  assert.equal(user!.otpCode, null); assert.equal(user!.otpResendAt, null);
  assert.ok("error" in await consumeOtp(mobile, "123456"));
});

test("SMS outbox repairs legacy paid tokens and records failures for retry", async () => {
  await SmsNotificationModel.create({ idempotencyKey: "legacy:paid", orderId: new mongoose.Types.ObjectId(), kind: "paid", receptor: mobile, template: "paid-test", token: "1234", token2: "۱۲٬۵۰۰٬۰۰۰ تومان", status: "pending" });
  globalThis.fetch = async (_input, init) => {
    assert.equal(new URLSearchParams(String(init?.body)).get("token2"), "12500000");
    return Response.json({ return: { status: 200 }, entries: [{ messageid: 77, status: 1 }] });
  };
  assert.equal((await processSmsOutbox()).sent, 1);
  await SmsNotificationModel.create({ idempotencyKey: "failed:paid", orderId: new mongoose.Types.ObjectId(), kind: "paid", receptor: mobile, template: "paid-test", token: "1234", token2: "100", status: "pending" });
  globalThis.fetch = async () => { throw new Error("private key and phone"); };
  assert.equal((await processSmsOutbox()).failed, 1);
  const failed = await SmsNotificationModel.findOne({ idempotencyKey: "failed:paid" }).lean();
  assert.equal(failed!.status, "failed"); assert.doesNotMatch(failed!.lastError!, /private key/);
});
