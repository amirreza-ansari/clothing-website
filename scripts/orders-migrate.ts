import mongoose from "mongoose";
import { loadOperationalEnvironment } from "./lib/operational-env";
import { connectDB } from "../src/lib/db";
import { OrderModel } from "../src/models/Order";

async function main() {
  loadOperationalEnvironment();
  await connectDB();
  const legacy = { $or: [{ lifecycleVersion: { $exists: false } }, { lifecycleVersion: 1 }] };
  console.log(JSON.stringify({ legacyPaid: await OrderModel.countDocuments({ ...legacy, paymentStatus: "paid" }),
    legacyUnpaid: await OrderModel.countDocuments({ ...legacy, paymentStatus: { $ne: "paid" } }), apply: process.argv.includes("--apply") }));
  if (!process.argv.includes("--apply")) return;
  // Never infer whether the previous implementation decremented inventory before a crash.
  await OrderModel.updateMany({ ...legacy, paymentStatus: "paid" }, { $set: { lifecycleVersion: 2,
    reservationStatus: "manual", fulfillmentStatus: "manual", paymentReviewRequired: true,
    fulfillmentNote: "سفارش قدیمی؛ موجودی و ثبت ارسال باید پیش از هر اقدامی بررسی شود." } });
  await OrderModel.updateMany({ ...legacy, paymentStatus: { $ne: "paid" } }, { $set: { lifecycleVersion: 2,
    reservationStatus: "released", fulfillmentStatus: "waiting", paymentNextCheckAt: new Date(), paymentReviewRequired: false } });
  // Add required indexes without dropping existing production indexes.
  await OrderModel.createIndexes();
  console.log("Migration complete. Inventory untouched; legacy paid orders are queued for review.");
}
void main().catch(() => { console.error("Migration failed; inspect configuration and database access."); process.exitCode = 1; }).finally(() => mongoose.disconnect());
