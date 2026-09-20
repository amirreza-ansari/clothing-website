import mongoose, { Types } from "mongoose";
import { loadOperationalEnvironment } from "./lib/operational-env";
import { OrderModel } from "../src/models/Order";
import { connectDB } from "../src/lib/db";

async function main() {
  loadOperationalEnvironment();
  await connectDB();
  const [action = "list", orderId, providerId, trackingCode, note] = process.argv.slice(2);
  if (action === "list") {
    const orders = await OrderModel.find({ $or: [{ fulfillmentStatus: "manual" }, { paymentReviewRequired: true }] })
      .select("_id paymentStatus reservationStatus fulfillmentStatus tipaxOrderId trackingCode fulfillmentStartedAt").limit(100).lean();
    console.log(JSON.stringify(orders, null, 2)); return;
  }
  if (!Types.ObjectId.isValid(orderId || "")) throw new Error("A valid order ID is required.");
  if (action === "lookup") {
    const { reconcileTipaxOrder } = await import("../src/lib/payment-lifecycle");
    console.log(await reconcileTipaxOrder(orderId) ? "Provider booking recovered." : "No unique booking found; no shipment was sent.");
    return;
  }
  const audit = { at: new Date(), action, note: note || "", providerId: providerId || null };
  let update: Record<string, unknown>;
  if (action === "record" && providerId && trackingCode && note) {
    // Operator looked up secondaryTraceCode=orderId in Tipax and found the booking.
    update = { fulfillmentStatus: "complete", fulfillmentNote: null, tipaxOrderId: providerId, trackingCode,
      shippingPaymentStatus: "POST_PAID_ON_DELIVERY" };
  } else if (action === "retry" && providerId === "--confirmed-absent" && trackingCode) {
    // Explicit human assertion that Tipax has no booking, after the old request settled.
    audit.note = trackingCode;
    update = { fulfillmentStatus: "pending", fulfillmentNote: null, fulfillmentStartedAt: null, shippingPaymentStatus: null };
  } else throw new Error("Use list | lookup ORDER | record ORDER TIPAX_ID TRACKING NOTE | retry ORDER --confirmed-absent NOTE");
  const result = await OrderModel.updateOne({ _id: orderId, paymentStatus: "paid", reservationStatus: "consumed",
    fulfillmentStatus: "manual", shippingMethod: "tipax", $or: [{ fulfillmentStartedAt: null }, { fulfillmentStartedAt: { $lt: new Date(Date.now() - 5 * 60_000) } }] },
    { $set: update, $push: { fulfillmentAudit: audit } });
  if (result.modifiedCount !== 1) throw new Error("Order is not eligible. Review inventory/legacy orders separately; wait for the previous request to settle.");
  console.log("Reconciliation saved. Pending shipments are picked up by the fulfillment worker.");
}
void main().catch(error => { console.error(error instanceof Error ? error.message : "Reconciliation failed."); process.exitCode = 1; }).finally(() => mongoose.disconnect());
