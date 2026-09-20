import "server-only";
import { randomUUID } from "node:crypto";
import { connectDB } from "./db";
import { OperationalGuardModel } from "@/models/OperationalGuard";
/** A crashed worker blocks new runs for at most one hour; order-level claims
 * remain the authority for payment/inventory/fulfillment idempotency. */
export async function withCronLease<T>(name: string, work: () => Promise<T>): Promise<T | null> {
  await connectDB();
  const id = `cron:${name}`, owner = randomUUID();
  const now = new Date();
  try {
    const acquired = await OperationalGuardModel.findOneAndUpdate(
      { _id: id, expiresAt: { $lte: now } },
      { $set: { owner, expiresAt: new Date(now.getTime() + 3_600_000) } },
      { upsert: true, returnDocument: "after" },
    );
    if (!acquired) return null;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return null;
    throw error;
  }
  try { return await work(); }
  finally { await OperationalGuardModel.deleteOne({ _id: id, owner }); }
}
