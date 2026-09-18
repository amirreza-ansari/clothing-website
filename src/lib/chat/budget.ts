import "server-only";
import { randomUUID } from "node:crypto";
import { connectDB } from "@/lib/db";
import { ChatUsageModel } from "@/models/ChatUsage";
import { tehranPeriod, type ChatConfig } from "./config";

export class ChatFailure extends Error {
  constructor(public readonly status: "budget" | "limited" | "unavailable") { super(status); }
}

export async function reserveBudget(amount: number, config: ChatConfig) {
  await connectDB();
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new ChatFailure("unavailable");
  const month = tehranPeriod();
  const id = randomUUID();
  try {
    await ChatUsageModel.updateOne({ _id: month }, { $setOnInsert: { chargedMilli: 0, calls: 0, errorCount: 0, pending: {}, halted: false } }, { upsert: true });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const reserved = await ChatUsageModel.updateOne(
    { _id: month, halted: { $ne: true }, chargedMilli: { $lte: config.budgetMilli - amount } },
    { $inc: { chargedMilli: amount, calls: 1 }, $set: { [`pending.${id}`]: amount } },
  );
  if (!reserved.modifiedCount) throw new ChatFailure("budget");
  return { month, id, amount };
}

export async function settleBudget(
  reservation: Awaited<ReturnType<typeof reserveBudget>>,
  actual: number | null,
  tokens: { input: number; output: number } | null,
  failed: boolean,
) {
  // Missing usage/timeouts retain the entire reservation. Crashes do too.
  const charge = actual ?? reservation.amount;
  await ChatUsageModel.updateOne(
    { _id: reservation.month, [`pending.${reservation.id}`]: reservation.amount },
    { $inc: { chargedMilli: charge - reservation.amount, errorCount: failed ? 1 : 0,
      inputTokens: tokens?.input ?? 0, outputTokens: tokens?.output ?? 0 },
      $unset: { [`pending.${reservation.id}`]: "" },
      ...(charge > reservation.amount ? { $set: { halted: true } } : {}),
    },
  );
}

export async function getChatUsage() {
  await connectDB();
  return ChatUsageModel.findById(tehranPeriod()).lean();
}
