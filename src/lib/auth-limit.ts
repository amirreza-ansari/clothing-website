import "server-only";
import { isIP } from "node:net";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { connectDB } from "./db";
import { authSecret } from "./session-token";
import { OperationalGuardModel } from "@/models/OperationalGuard";
export const AUTH_LIMIT_MESSAGE = "درخواست‌های زیادی ارسال شده است. لطفاً چند دقیقه بعد دوباره تلاش کنید.";
/** Atomic fixed windows shared across replicas. TTL is cleanup, not enforcement. */
export async function consumeAuthBucket(key: string, limit: number, now = Date.now()): Promise<boolean> {
  await connectDB();
  const window = Math.floor(now / 900_000);
  const id = `auth:${createHmac("sha256", authSecret()).update(`${key}:${window}`).digest("hex")}`;
  try {
    await OperationalGuardModel.updateOne({ _id: id }, { $setOnInsert: { count: 0, expiresAt: new Date((window + 2) * 900_000) } }, { upsert: true });
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
  }
  const result = await OperationalGuardModel.updateOne({ _id: id, count: { $lt: limit } }, { $inc: { count: 1 } });
  return result.modifiedCount === 1;
}
export async function allowAuthAttempt(kind: "login" | "signup" | "admin" | "otp-request" | "otp-verify", mobile = ""): Promise<boolean> {
  const trusted = process.env.AUTH_TRUSTED_IP_HEADER;
  const header = trusted && ["x-real-ip", "x-forwarded-for"].includes(trusted) ? (await headers()).get(trusted) : null;
  const forwarded = header?.split(",")[0].trim();
  const address = forwarded && isIP(forwarded) ? forwarded : "shared";
  const ipLimit = kind === "admin" ? 10 : kind === "signup" ? 10 : kind === "otp-request" ? 8 : kind === "otp-verify" ? 20 : 30;
  if (!(await consumeAuthBucket(`${kind}:ip:${address}`, ipLimit))) return false;
  return kind === "admin" || consumeAuthBucket(`${kind}:account:${mobile}`, kind === "otp-request" ? 4 : kind === "otp-verify" ? 10 : 5);
}
