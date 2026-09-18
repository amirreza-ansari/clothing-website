import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { ChatGuardModel } from "@/models/ChatUsage";
import { connectDB } from "@/lib/db";
import { ChatFailure } from "./budget";
import { tehranPeriod, type ChatConfig } from "./config";
import { UUID_PATTERN } from "./contracts";

export const CHAT_COOKIE = "lamerd_chat";
const hash = (value: string, secret: string) => createHmac("sha256", secret).update(value).digest("hex");
export function newSession(secret: string) {
  const id = randomUUID();
  return `${id}.${hash(id, secret)}`;
}
export function readSession(cookie: string | undefined, secret: string): string | null {
  if (!cookie || cookie.length > 110) return null;
  const [id, signature, extra] = cookie.split(".");
  if (!UUID_PATTERN.test(id) || !signature || !/^[a-f0-9]{64}$/.test(signature) || extra) return null;
  const expected = hash(id, secret);
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? id : null;
}

async function initialize(id: string, expiresAt: Date) {
  try {
    await ChatGuardModel.updateOne({ _id: id }, { $setOnInsert: { count: 0, activeUntil: new Date(0), requests: [], expiresAt } }, { upsert: true });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
}
async function take(id: string, limit: number, expiresAt: Date) {
  await initialize(id, expiresAt);
  const result = await ChatGuardModel.updateOne({ _id: id, count: { $lt: limit } }, { $inc: { count: 1 } });
  if (!result.modifiedCount) throw new ChatFailure("limited");
}

export async function acquireChatGuard(session: string, requestId: string, headers: Headers, config: ChatConfig) {
  await connectDB();
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  // This header must be overwritten by the trusted deployment proxy. Otherwise
  // all clients share a conservative IP bucket; never trust arbitrary headers.
  const forwarded = config.ipHeader ? headers.get(config.ipHeader)?.split(",")[0].trim() : undefined;
  const ip = forwarded && isIP(forwarded) ? forwarded : "shared";
  const ipKey = hash(`${tehranPeriod(now, true)}:${ip}`, config.secret);
  const minute = Math.floor(now.getTime() / 60_000);
  await take(`ip-minute:${ipKey}:${minute}`, 20, tomorrow);
  await take(`ip-day:${ipKey}`, 150, tomorrow);
  const key = `session:${session}`;
  await initialize(key, tomorrow);
  const lock = await ChatGuardModel.updateOne(
    { _id: key, activeUntil: { $lte: now } },
    { $set: { activeUntil: new Date(now.getTime() + 120_000), activeRequest: requestId, expiresAt: tomorrow } },
  );
  if (!lock.modifiedCount) throw new ChatFailure("limited");
  try {
    const dailyKey = `session-day:${session}:${tehranPeriod(now, true)}`;
    await initialize(dailyKey, tomorrow);
    const daily = await ChatGuardModel.updateOne(
      { _id: dailyKey, count: { $lt: 30 }, requests: { $ne: requestId } },
      { $inc: { count: 1 }, $push: { requests: requestId } },
    );
    if (!daily.modifiedCount) throw new ChatFailure("limited");
    await take(`session-minute:${session}:${minute}`, 5, tomorrow);
  } catch (error) {
    await releaseChatGuard(key, requestId);
    throw error;
  }
  return key;
}

export async function releaseChatGuard(key: string, requestId: string) {
  await ChatGuardModel.updateOne({ _id: key, activeRequest: requestId }, { $set: { activeUntil: new Date(0), activeRequest: "" } });
}
