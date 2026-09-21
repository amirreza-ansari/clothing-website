import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { loadStagingEnvironment, assertStagingWriteAccess } from "./lib/staging";

async function main() {
  loadStagingEnvironment();
  const origin = assertStagingWriteAccess();
  const [mode, argument, evidencePath = "/tmp/lamerd-staging-evidence.json"] = process.argv.slice(2);
  const { connectDB } = await import("../src/lib/db");
  const { OrderModel } = await import("../src/models/Order");
  const { ProductModel } = await import("../src/models/Product");
  await connectDB();
  if (mode === "start") {
    if (!argument) throw new Error("Pass a JSON checkout payload file (keep recipient details out of git).");
    const body = JSON.parse(await readFile(argument, "utf8"));
    assert.equal(body.shippingMethod, "tipax", "Success verification must exercise postpaid shipping.");
    const response = await fetch(`${origin}/api/payment/request`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(40_000) });
    assert.equal(response.status, 200, "Staging payment request failed.");
    const payment = await response.json();
    const order = await OrderModel.findById(payment.orderId);
    assert.ok(order, "Deployment and verification script must use the same staging database.");
    assert.equal(order.reservationStatus, "held");
    assert.equal(order.zarinpalAuthority, payment.authority);
    const products = await ProductModel.find({ _id: { $in: order.items.map(item => item.productId) } }).lean();
    assert.equal(new URL(payment.paymentUrl).hostname, "sandbox.zarinpal.com");
    await writeFile(evidencePath, JSON.stringify({ startedAt: new Date().toISOString(), origin, orderId: order.id,
      authority: payment.authority, reservedInventory: products.map(item => ({ id: String(item._id), stock: item.stock, reservedStock: item.reservedStock })) }, null, 2), { mode: 0o600 });
    console.log(`Complete the sandbox payment in your browser: ${payment.paymentUrl}`);
    console.log(`Then run: npm run staging:checkout -- finish ${evidencePath}`);
    return;
  }
  if (mode !== "finish" || !argument) throw new Error("Use start <checkout.json> [evidence.json] or finish <evidence.json>.");
  const evidence = JSON.parse(await readFile(argument, "utf8"));
  assert.equal(evidence.origin, origin);
  const verify = () => fetch(`${origin}/api/checkout/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: evidence.orderId, authority: evidence.authority }), signal: AbortSignal.timeout(40_000) });
  const callback = await fetch(`${origin}/api/payment/callback?Authority=${encodeURIComponent(evidence.authority)}&Status=OK`, { redirect: "manual", signal: AbortSignal.timeout(40_000) });
  assert.equal(callback.status, 307, "Expected the verified gateway callback to redirect.");
  const destination = new URL(callback.headers.get("location") || "", origin);
  assert.equal(destination.pathname, "/checkout/payment/result");
  assert.equal(destination.searchParams.get("orderId"), evidence.orderId);
  const first = await verify(); assert.equal(first.status, 200, "Sandbox payment has not been verified.");
  assert.equal((await first.json()).ok, true);
  const worker = await fetch(`${origin}/api/cron/fulfillment`, { method: "POST", headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(60_000) });
  assert.equal(worker.status, 200); assert.equal((await worker.json()).errors, 0);
  const order = await OrderModel.findById(evidence.orderId);
  assert.ok(order); assert.equal(order.paymentStatus, "paid"); assert.ok(order.zarinpalRefId);
  assert.equal(order.reservationStatus, "consumed"); assert.equal(order.fulfillmentStatus, "pending");
  assert.equal(order.shippingPaymentStatus, "POST_PAID_ON_DELIVERY");
  assert.equal(order.trackingCode, null);
  // Dedicated staging products must have no concurrent edits or other orders during this check.
  const inventory = await ProductModel.find({ _id: { $in: order.items.map(item => item.productId) } }).lean();
  for (const before of evidence.reservedInventory) {
    const after = inventory.find(item => String(item._id) === before.id); assert.ok(after);
    const qty: number = order.items.filter((item) => item.productId === before.id).reduce((sum: number, item) => sum + item.qty, 0);
    assert.equal(after.stock, before.stock - qty); assert.equal(after.reservedStock, before.reservedStock - qty);
  }
  assert.equal((await verify()).status, 200);
  const failedReplay = await fetch(`${origin}/api/payment/callback?Authority=${encodeURIComponent(evidence.authority)}&Status=NOK`, { redirect: "manual", signal: AbortSignal.timeout(40_000) });
  assert.equal(failedReplay.status, 307);
  assert.equal((await OrderModel.findById(order.id))!.paymentStatus, "paid");
  const replayInventory = await ProductModel.find({ _id: { $in: inventory.map(item => item._id) } }).lean();
  for (const item of inventory) {
    const replay = replayInventory.find(entry => String(entry._id) === String(item._id));
    assert.equal(replay?.stock, item.stock); assert.equal(replay?.reservedStock, item.reservedStock);
  }
  const result = await fetch(`${origin}/checkout/payment/result?orderId=${order.id}`);
  assert.equal(result.status, 200); assert.ok((await result.text()).includes("پرداخت با موفقیت انجام شد"));
  await writeFile(argument, JSON.stringify({ ...evidence, completedAt: new Date().toISOString(), verified: true,
    paymentRef: order.zarinpalRefId, shippingPaymentStatus: order.shippingPaymentStatus, duplicateVerification: "passed", callbackReplay: "passed", inventory: "passed", resultPage: "passed" }, null, 2), { mode: 0o600 });
  console.log("Live staging payment, inventory, postpaid shipping terms and result page verified. Evidence saved to the supplied file.");
}
void main().catch(error => { console.error(error instanceof assert.AssertionError ? error.message : "Staging verification failed. Check arguments, configuration and network access."); process.exitCode = 1; }).finally(() => mongoose.disconnect());
