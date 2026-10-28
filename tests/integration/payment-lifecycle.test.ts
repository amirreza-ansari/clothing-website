import assert from "node:assert/strict";
import { before, after, beforeEach, test } from "node:test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import mongoose, { Types } from "mongoose";
import { connectDB } from "../../src/lib/db";
import { ProductModel } from "../../src/models/Product";
import { OrderModel } from "../../src/models/Order";
import { CouponModel } from "../../src/models/Coupon";
import { resolveCoupon } from "../../src/lib/coupons";
import { ReviewModel } from "../../src/models/Review";
import { UserModel } from "../../src/models/User";
import { submitProductReview, moderateProductReview } from "../../src/lib/reviews";
import { resolveCheckoutItem } from "../../src/lib/checkout";
import { reserveOrder, markOrderPaidAfterZarinPal, releaseExpiredReservation, releaseFailedPaymentReservation, recoverPayments } from "../../src/lib/payment-lifecycle";
import { requestZarinPalPayment, verifyZarinPalPayment } from "../../src/lib/zarinpal";
import { clearOrphanedProductReservation, deleteAdminOrder, deleteAdminProduct } from "../../src/lib/admin-inventory";
import { listAdminProducts } from "../../src/lib/admin-products";
import { SmsNotificationModel } from "../../src/models/SmsNotification";

let mongod: ChildProcess;
let directory: string;
const realFetch = globalThis.fetch;
const snapshot = { userId: new Types.ObjectId(), shippingMethod: "tipax", shippingCost: 100,
  deliveryDate: "1405/06/30", deliverySlot: "15-16",
  address: { postalCode: "1234567890", address: "نشانی آزمایشی", city: "لامرد", receiverName: "آزمایش", receiverPhone: "09123456789" } };

before(async () => {
  const server = createServer();
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const port = (server.address() as { port: number }).port;
  await new Promise<void>(resolve => server.close(() => resolve()));
  directory = await mkdtemp(join(tmpdir(), "lamerd-payment-tests-"));
  mongod = spawn("mongod", ["--dbpath", directory, "--port", String(port), "--bind_ip", "127.0.0.1", "--replSet", "lamerdtest", "--logpath", join(directory, "mongo.log")], { stdio: "ignore" });
  const uri = `mongodb://127.0.0.1:${port}/lifecycle_test?directConnection=true`;
  let ready = false;
  for (let i = 0; i < 100; i++) {
    const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 300 });
    try {
      await client.connect();
      await client.db("admin").command({ replSetInitiate: { _id: "lamerdtest", members: [{ _id: 0, host: `127.0.0.1:${port}` }] } });
      ready = true; break;
    } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    finally { await client.close(); }
  }
  assert.ok(ready, "Local MongoDB replica set did not start");
  process.env.MONGODB_URI = uri;
  await connectDB();
  for (let i = 0; i < 100; i++) {
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (hello.isWritablePrimary) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await ProductModel.createCollection(); await OrderModel.createCollection();
  await SmsNotificationModel.createCollection();
  await OrderModel.createIndexes();
  await CouponModel.createIndexes();
  await ReviewModel.createIndexes();
  await UserModel.createIndexes();
  process.env.ZARINPAL_MERCHANT_ID = "test-only-merchant";
  process.env.ZARINPAL_SANDBOX = "true";
}, { timeout: 60_000 });

after(async () => {
  globalThis.fetch = realFetch;
  await mongoose.disconnect();
  if (mongod && mongod.exitCode === null) {
    const stopped = new Promise(resolve => mongod.once("exit", resolve)); mongod.kill("SIGTERM"); await stopped;
  }
  if (directory) await rm(directory, { recursive: true, force: true });
});
beforeEach(async () => {
  globalThis.fetch = realFetch;
  await OrderModel.deleteMany({}); await ProductModel.deleteMany({});
  await CouponModel.deleteMany({}); await ReviewModel.deleteMany({}); await UserModel.deleteMany({});
  await SmsNotificationModel.deleteMany({});
});

async function product(stock = 1) {
  return ProductModel.create({ name: "لپ‌تاپ آزمایشی", slug: new Types.ObjectId().toString(), brand: "ASUS", price: 10000, stock,
    warranty: "گارانتی آزمایشی", categoryId: new Types.ObjectId(), specs: { cpu: "test", gpu: "test", ram: 8, storage: "SSD", screenSize: 14 } });
}
async function reserve(id: string, quantity = 1) {
  return reserveOrder([{ productId: id, quantity }], resolveCheckoutItem, snapshot);
}
async function authority(id: string) {
  const authority = `A${id}`;
  await OrderModel.updateOne({ _id: id }, { $set: { zarinpalAuthority: authority } });
  return { orderId: id, authority, refId: `R${id}` };
}

test("admin pagination shows all 27 products exactly once despite identical refresh timestamps", async () => {
  const template = (await product()).toObject();
  await ProductModel.deleteMany({});
  const timestamp = new Date("2026-10-28T14:15:00.997Z");
  const documents = Array.from({ length: 27 }, (_, index) => ({
    ...template, _id: new Types.ObjectId(), slug: `surface-${index}`, slugs: [`surface-${index}`],
    name: index === 0
      ? "لپ تاپ 14.4 اینچی مایکروسافت مدل  Surface laptop Studio i7 11370H 16gb 512gb RTX3050 TI"
      : `لپتاپ استوک Surface مدل ${index}`,
    brand: "Microsoft", createdAt: timestamp, updatedAt: timestamp,
  }));
  await ProductModel.collection.insertMany(documents);
  const first = await listAdminProducts({});
  // Automatic pricing changes must not reshuffle the next page.
  await ProductModel.updateMany({}, { $set: { price: 20000 } });
  const second = await listAdminProducts({ page: "2" });
  const ids = [...first.products, ...second.products].map((item) => String(item._id));
  assert.equal(first.total, 27);
  assert.equal(new Set(ids).size, 27);
  assert.deepEqual(ids, documents.map((item) => String(item._id)).sort().reverse());
  for (const q of ["Surface Studio", "مايكروسافت ۱۴.۴ Studio", documents[0].name]) {
    const result = await listAdminProducts({ q });
    assert.equal(result.total, 1);
    assert.equal(String(result.products[0]._id), String(documents[0]._id));
  }
  assert.equal((await listAdminProducts({ q: ".*" })).total, 0);
  assert.equal((await listAdminProducts({ q: "Studio", page: "999" })).page, 1);
  await ProductModel.deleteMany({ _id: { $in: second.products.map((item) => item._id) } });
  const afterDelete = await listAdminProducts({ page: "2" });
  assert.equal(afterDelete.page, 1);
  assert.equal(afterDelete.products.length, 20);
});

test("admin can delete orphaned reservations and safely repeat a successful deletion", async () => {
  const item = await product(98);
  await ProductModel.updateOne({ _id: item.id }, { $set: { reservedStock: 2 } });
  await deleteAdminProduct(item.id);
  assert.equal(await ProductModel.findById(item.id), null);
  await deleteAdminProduct(item.id);
  const legacy = await product();
  await ProductModel.collection.updateOne({ _id: legacy._id }, { $set: { reservedStock: null } });
  await deleteAdminProduct(legacy.id);
  assert.equal(await ProductModel.findById(legacy.id), null);
});

test("orphan repair restores availability without changing product stock or legitimate holds", async () => {
  const item = await product(98);
  await ProductModel.updateOne({ _id: item.id }, { $set: { reservedStock: 2 } });
  const result = await clearOrphanedProductReservation(item.id);
  assert.equal(result.previousReservedStock, 2);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 98);
  assert.equal(stored!.reservedStock, 0);
  await reserve(item.id, 1);
  await assert.rejects(clearOrphanedProductReservation(item.id), /سفارش رزروشده/);
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 1);
});

test("admin deletion protects held and manual reservations even with an inconsistent counter", async () => {
  const item = await product();
  const order = await reserve(item.id);
  await assert.rejects(deleteAdminProduct(item.id.toUpperCase()), /رزرو شده/);
  assert.ok(await ProductModel.findById(item.id));
  await OrderModel.updateOne({ _id: order.id }, { $set: { reservationStatus: "manual" } });
  await ProductModel.updateOne({ _id: item.id }, { $set: { reservedStock: 0 } });
  await assert.rejects(deleteAdminProduct(item.id), /نیازمند بررسی/);
  await assert.rejects(deleteAdminOrder(order.id), /نیازمند بررسی/);
  assert.ok(await OrderModel.findById(order.id));
});

test("deleting an unpaid order releases only its own units and removes its queued messages", async () => {
  const item = await product(5);
  const first = await reserve(item.id, 2);
  await reserve(item.id, 1);
  await SmsNotificationModel.create({ idempotencyKey: first.id, orderId: first.id,
    kind: "paid", receptor: "09123456789", template: "test" });
  await deleteAdminOrder(first.id);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 5);
  assert.equal(stored!.reservedStock, 1);
  assert.equal(await OrderModel.findById(first.id), null);
  assert.equal(await SmsNotificationModel.countDocuments({ orderId: first.id }), 0);
  await assert.rejects(deleteAdminOrder(first.id), /پیدا نشد/);
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 1);
});

test("deleting paid and released orders never restores sold stock or releases another order's units", async () => {
  const item = await product(5);
  const paid = await reserve(item.id, 1);
  await markOrderPaidAfterZarinPal(await authority(paid.id));
  const released = await reserve(item.id, 1);
  await releaseFailedPaymentReservation(released.id);
  await reserve(item.id, 1);
  await deleteAdminOrder(paid.id);
  await deleteAdminOrder(released.id);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 4);
  assert.equal(stored!.reservedStock, 1);
});

test("order deletion rolls back earlier releases when an inventory counter is inconsistent", async () => {
  const first = await product();
  const second = await product();
  const order = await reserveOrder([{ productId: first.id, quantity: 1 }, { productId: second.id, quantity: 1 }], resolveCheckoutItem, snapshot);
  await ProductModel.updateOne({ _id: second.id }, { $set: { reservedStock: 0 } });
  await assert.rejects(deleteAdminOrder(order.id), /ناسازگار/);
  assert.ok(await OrderModel.findById(order.id));
  assert.equal((await ProductModel.findById(first.id))!.reservedStock, 1);
});

test("product deletion racing a checkout cannot leave an order holding a deleted product", async () => {
  const item = await product();
  const [deletion, reservation] = await Promise.allSettled([deleteAdminProduct(item.id), reserve(item.id)]);
  assert.ok(deletion.status === "fulfilled" || reservation.status === "fulfilled");
  const stored = await ProductModel.findById(item.id);
  if (reservation.status === "fulfilled") {
    assert.equal(deletion.status, "rejected");
    assert.equal(stored!.reservedStock, 1);
  } else {
    assert.equal(stored, null);
    assert.equal(await OrderModel.countDocuments(), 0);
  }
});

test("concurrent order deletions release inventory once", async () => {
  const item = await product(2);
  const order = await reserve(item.id);
  const results = await Promise.allSettled([deleteAdminOrder(order.id), deleteAdminOrder(order.id)]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 2);
  assert.equal(stored!.reservedStock, 0);
});

test("concurrent checkouts reserve the last unit once", async () => {
  const item = await product();
  const results = await Promise.allSettled(Array.from({ length: 8 }, () => reserve(item.id)));
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(await OrderModel.countDocuments(), 1);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 1); assert.equal(stored!.reservedStock, 1);
});

test("multi-item failure rolls back earlier reservations and order creation", async () => {
  const first = await product(2); const second = await product(0);
  await assert.rejects(reserveOrder([{ productId: first.id, quantity: 1 }, { productId: second.id, quantity: 1 }], resolveCheckoutItem, snapshot));
  assert.equal((await ProductModel.findById(first.id))!.reservedStock, 0);
  assert.equal(await OrderModel.countDocuments(), 0);
});

test("duplicate lines cannot exceed stock", async () => {
  const item = await product();
  await assert.rejects(reserveOrder([{ productId: item.id, quantity: 1 }, { productId: item.id, quantity: 1 }], resolveCheckoutItem, snapshot));
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 0);
});

test("duplicate confirmations consume stock once and leave postpaid shipping for the shop", async () => {
  const item = await product(3); const order = await reserve(item.id, 2); const payment = await authority(order.id);
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error("Unexpected external call"); };
  const results = await Promise.all(Array.from({ length: 6 }, () => markOrderPaidAfterZarinPal(payment)));
  assert.equal(results.filter(result => !result.alreadyPaid).length, 1);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 1); assert.equal(stored!.reservedStock, 0);
  assert.equal((await OrderModel.findById(order.id))!.fulfillmentStatus, "pending");
  await recoverPayments();
  const paid = await OrderModel.findById(order.id);
  assert.equal(paid!.fulfillmentStatus, "pending");
  assert.equal(paid!.shippingPaymentStatus, "POST_PAID_ON_DELIVERY");
  assert.equal(paid!.trackingCode, null);
  assert.equal(paid!.status, "processing");
  assert.equal(requests, 0);
});

test("payment persistence failure rolls back inventory and can recover", async () => {
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  // Force a validation error after inventory writes inside the transaction.
  await OrderModel.collection.updateOne({ _id: order._id }, { $set: { "address.postalCode": "invalid" } });
  await assert.rejects(markOrderPaidAfterZarinPal(payment));
  assert.equal((await ProductModel.findById(item.id))!.stock, 1);
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 1);
  assert.equal((await OrderModel.findById(order.id))!.paymentStatus, "pending");
  await OrderModel.collection.updateOne({ _id: order._id }, { $set: { "address.postalCode": "1234567890" } });
  await markOrderPaidAfterZarinPal(payment);
  assert.equal((await ProductModel.findById(item.id))!.stock, 0);
});

test("expired reservations release once and late payments cannot oversell", async () => {
  const item = await product(); const first = await reserve(item.id); const payment = await authority(first.id);
  await OrderModel.updateOne({ _id: first._id }, { $set: { reservationExpiresAt: new Date(0) } });
  const released = await Promise.all([releaseExpiredReservation(first.id), releaseExpiredReservation(first.id)]);
  assert.equal(released.filter(Boolean).length, 1);
  const second = await reserve(item.id); await markOrderPaidAfterZarinPal(await authority(second.id));
  await markOrderPaidAfterZarinPal(payment);
  const stored = await OrderModel.findById(first.id);
  assert.equal(stored!.paymentStatus, "paid"); assert.equal(stored!.fulfillmentStatus, "manual");
  assert.equal(stored!.paymentReviewRequired, true);
  assert.equal((await ProductModel.findById(item.id))!.stock, 0);
});

test("payment racing expiration is atomic", async () => {
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  await OrderModel.updateOne({ _id: order._id }, { $set: { reservationExpiresAt: new Date(0) } });
  await Promise.all([releaseExpiredReservation(order.id), markOrderPaidAfterZarinPal(payment)]);
  const stored = await ProductModel.findById(item.id);
  assert.equal(stored!.stock, 0); assert.equal(stored!.reservedStock, 0);
  assert.equal((await OrderModel.findById(order.id))!.reservationStatus, "consumed");
});

test("failed initiation releases stock immediately and duplicate cleanup cannot release it twice", async () => {
  const item = await product(); const order = await reserve(item.id);
  const released = await Promise.all([releaseFailedPaymentReservation(order.id), releaseFailedPaymentReservation(order.id)]);
  assert.equal(released.filter(Boolean).length, 1);
  const stored = await OrderModel.findById(order.id);
  assert.equal(stored!.paymentStatus, "failed");
  assert.equal(stored!.reservationStatus, "released");
  assert.equal(stored!.paymentNextCheckAt, null);
  assert.equal((await ProductModel.findById(item.id))!.stock, 1);
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 0);
  await reserve(item.id);
});

test("failed initiation cleanup never releases an issued payment or changes a paid order", async () => {
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  assert.equal(await releaseFailedPaymentReservation(order.id), false);
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 1);
  await markOrderPaidAfterZarinPal(payment);
  assert.equal(await releaseFailedPaymentReservation(order.id), false);
  assert.equal((await OrderModel.findById(order.id))!.paymentStatus, "paid");
  assert.equal((await ProductModel.findById(item.id))!.stock, 0);
});

test("callback verification outage preserves the order reference and remains recoverable", async () => {
  const { GET: callback } = await import("../../src/app/api/payment/callback/route");
  const { NextRequest } = await import("next/server");
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  globalThis.fetch = async () => { throw new Error("Temporary gateway outage"); };
  const response = await callback(new NextRequest(`http://localhost/api/payment/callback?Authority=${payment.authority}&Status=OK`));
  assert.equal(new URL(response.headers.get("location")!).searchParams.get("orderId"), order.id);
  assert.equal((await OrderModel.findById(order.id))!.paymentStatus, "pending");
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 1);
  await OrderModel.updateOne({ _id: order._id }, { $set: { paymentNextCheckAt: new Date(0) } });
  globalThis.fetch = async () => Response.json({ data: { code: 100, ref_id: "recovered-receipt" } });
  assert.equal((await recoverPayments()).verified, 1);
});

test("worker recovers lost callbacks without contacting a shipping provider", async () => {
  const item = await product(); const order = await reserve(item.id); await authority(order.id);
  await OrderModel.updateOne({ _id: order._id }, { $set: { paymentNextCheckAt: new Date(0) } });
  const requests: string[] = [];
  globalThis.fetch = async input => {
    requests.push(String(input));
    assert.equal(String(input), "https://sandbox.zarinpal.com/pg/v4/payment/verify.json");
    return Response.json({ data: { code: 101, ref_id: "verified-fixture" } });
  };
  const report = await recoverPayments();
  assert.equal(report.verified, 1); assert.equal(report.errors, 0);
  await recoverPayments();
  assert.equal(requests.length, 1);
  const stored = await OrderModel.findById(order.id);
  assert.equal(stored!.paymentStatus, "paid");
  assert.equal(stored!.fulfillmentStatus, "pending");
  assert.equal(stored!.shippingPaymentStatus, "POST_PAID_ON_DELIVERY");
  assert.equal(stored!.trackingCode, null);
});

test("worker leaves legacy shipping attempts and stored tracking untouched without courier requests", async () => {
  const item = await product(3);
  const orders = [];
  for (const fulfillmentStatus of ["pending", "sending", "manual"]) {
    const order = await reserve(item.id);
    await markOrderPaidAfterZarinPal(await authority(order.id));
    await OrderModel.collection.updateOne({ _id: order._id }, { $set: {
      fulfillmentStatus, fulfillmentStartedAt: new Date(0), fulfillmentNextCheckAt: new Date(0),
      trackingCode: "existing-tracking",
    } });
    orders.push({ id: order.id, fulfillmentStatus });
  }
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error("Unexpected external call"); };
  assert.deepEqual(await recoverPayments(), { verified: 0, released: 0, errors: 0 });
  assert.equal(requests, 0);
  for (const order of orders) {
    const stored = await OrderModel.findById(order.id);
    assert.equal(stored!.fulfillmentStatus, order.fulfillmentStatus);
    assert.equal(stored!.trackingCode, "existing-tracking");
  }
});

test("sandbox request uses Rial amount and omits broken contact metadata; missing ref never confirms", async () => {
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://sandbox.zarinpal.com/pg/v4/payment/request.json");
    const body = JSON.parse(String(init?.body)); assert.equal(body.amount, 125000); assert.equal(body.metadata, undefined);
    return Response.json({ data: { code: 100, authority: "sandbox-authority" } });
  };
  const payment = await requestZarinPalPayment({ amount: 12500, callbackUrl: "https://staging.example/api/payment/callback", description: "آزمایش", mobile: "09123456789" });
  assert.equal(payment.paymentUrl, "https://sandbox.zarinpal.com/pg/StartPay/sandbox-authority");
  globalThis.fetch = async () => Response.json({ data: { code: 100 } });
  assert.equal((await verifyZarinPalPayment({ amount: 12500, authority: payment.authority })).ok, false);
});


test("a failed callback cannot downgrade a paid order and verification rejects a mismatched authority", async () => {
  const { GET: callback } = await import("../../src/app/api/payment/callback/route");
  const { POST: verify } = await import("../../src/app/api/checkout/verify/route");
  const { NextRequest } = await import("next/server");
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  await markOrderPaidAfterZarinPal(payment);
  const response = await callback(new NextRequest(`http://localhost/api/payment/callback?Authority=${payment.authority}&Status=NOK`));
  assert.equal(response.status, 307);
  assert.equal((await OrderModel.findById(order.id))!.paymentStatus, "paid");
  const mismatch = await verify(new Request("http://localhost/api/checkout/verify", { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, authority: "different-authority" }) }));
  assert.equal(mismatch.status, 400);
  assert.equal((await ProductModel.findById(item.id))!.stock, 0);
});

test("legacy paid orders can repair a missing receipt without another inventory decrement", async () => {
  const item = await product(); const order = await reserve(item.id); const payment = await authority(order.id);
  await markOrderPaidAfterZarinPal(payment);
  await OrderModel.updateOne({ _id: order._id }, { $set: { zarinpalRefId: null } });
  const result = await markOrderPaidAfterZarinPal(payment);
  assert.equal(result.alreadyPaid, true);
  assert.equal((await OrderModel.findById(order.id))!.zarinpalRefId, payment.refId);
  assert.equal((await ProductModel.findById(item.id))!.stock, 0);
});

test("auth limits are atomic across concurrent attempts and expire by window", async () => {
  const { consumeAuthBucket } = await import("../../src/lib/auth-limit");
  const { OperationalGuardModel } = await import("../../src/models/OperationalGuard");
  await OperationalGuardModel.createCollection();
  await OperationalGuardModel.createIndexes();
  const key = new Types.ObjectId().toString();
  const now = Math.floor(Date.now() / 900_000) * 900_000;
  const results = await Promise.all(Array.from({ length: 20 }, () => consumeAuthBucket(key, 5, now)));
  assert.equal(results.filter(Boolean).length, 5);
  assert.equal(await consumeAuthBucket(key, 5, now + 900_000), true);
});

test("cron lease prevents overlap and releases after success or failure", async () => {
  const { withCronLease } = await import("../../src/lib/cron-lease");
  let release!: () => void;
  let started!: () => void;
  const ready = new Promise<void>(resolve => { started = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  const first = withCronLease("test", async () => { started(); await gate; return "done"; });
  await ready;
  assert.equal(await withCronLease("test", async () => "overlapped"), null);
  release(); assert.equal(await first, "done");
  await assert.rejects(withCronLease("test", async () => { throw new Error("failed"); }));
  assert.equal(await withCronLease("test", async () => "recovered"), "recovered");
});

test("coupon checkout uses server prices, persists its discount and verifies the discounted amount", async () => {
  const item = await product(5);
  const coupon = await CouponModel.create({ code: "SAVE10", kind: "percent", value: 10 });
  const order = await reserveOrder([{ productId: item.id, quantity: 2 }], resolveCheckoutItem, {
    ...snapshot, discountCode: " save۱۰ ", discountAmount: 19999, totalAmount: 1,
  });
  assert.equal(order.discountCode, "SAVE10");
  assert.equal(String(order.couponId), coupon.id);
  assert.equal(order.discountAmount, 2000);
  assert.equal(order.totalAmount, 18100);
  globalThis.fetch = async (url, init) => {
    assert.equal(JSON.parse(String(init?.body)).amount, 181000);
    return Response.json({ data: String(url).endsWith("request.json")
      ? { code: 100, authority: "discounted-authority" }
      : { code: 100, ref_id: "discounted-receipt" } });
  };
  await requestZarinPalPayment({ amount: order.totalAmount, callbackUrl: "https://shop.test/callback", description: "آزمایشی" });
  assert.equal((await verifyZarinPalPayment({ amount: order.totalAmount, authority: "discounted-authority" })).ok, true);
  await CouponModel.updateOne({ _id: coupon.id }, { $set: { value: 50, isActive: false } });
  assert.equal((await OrderModel.findById(order.id))!.totalAmount, 18100);
  const payment = await authority(order.id);
  await markOrderPaidAfterZarinPal(payment);
  await markOrderPaidAfterZarinPal(payment);
  assert.equal((await OrderModel.findById(order.id))!.discountAmount, 2000);
  assert.equal((await ProductModel.findById(item.id))!.stock, 3);
});

test("invalid or newly expired coupons fail checkout without reserving stock or creating an order", async () => {
  const item = await product();
  const coupon = await CouponModel.create({ code: "SHORT", kind: "fixed", value: 1000 });
  assert.equal((await resolveCoupon("SHORT", 10000)).discountAmount, 1000);
  await CouponModel.updateOne({ _id: coupon.id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  for (const discountCode of ["SHORT", "MISSING"]) {
    await assert.rejects(reserveOrder([{ productId: item.id, quantity: 1 }], resolveCheckoutItem, { ...snapshot, discountCode }));
  }
  assert.equal((await ProductModel.findById(item.id))!.reservedStock, 0);
  assert.equal(await OrderModel.countDocuments(), 0);
});

test("fixed coupons cannot reduce packaging charges and absent coupons ignore forged discounts", async () => {
  const item = await product(3);
  await CouponModel.create({ code: "FREE", kind: "fixed", value: 999999 });
  const discounted = await reserveOrder([{ productId: item.id, quantity: 1 }], resolveCheckoutItem, { ...snapshot, discountCode: "FREE" });
  assert.equal(discounted.totalAmount, snapshot.shippingCost);
  const regular = await reserveOrder([{ productId: item.id, quantity: 1 }], resolveCheckoutItem, { ...snapshot, discountAmount: 10000 });
  assert.equal(regular.totalAmount, 10100);
  assert.equal(regular.discountAmount, 0);
  assert.equal(regular.discountCode, null);
});

test("concurrent reviews allow one per user/product, are pending, and never trust approval fields", async () => {
  const item = await product();
  const user = await UserModel.create({ mobileNumber: "09123456789", name: "کاربر آزمایشی" });
  const input = { productId: item.id, rating: 5, comment: "دیدگاه در انتظار تأیید", isApproved: true, userId: new Types.ObjectId().toString() };
  const results = await Promise.allSettled(Array.from({ length: 8 }, () => submitProductReview(user.id, input)));
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(await ReviewModel.countDocuments({ isApproved: true }), 0);
  const stored = await ReviewModel.findOne({ productId: item.id });
  assert.equal(String(stored!.userId), user.id);
  assert.equal(stored!.isApproved, false);
  const another = await product();
  await submitProductReview(user.id, { ...input, productId: another.id });
  assert.equal(await ReviewModel.countDocuments(), 2);
});

test("blocked, deleted and anonymous users cannot review; nonexistent products reject reviews", async () => {
  const item = await product();
  const user = await UserModel.create({ mobileNumber: "09123456789", name: "کاربر مسدود", isBlocked: true });
  const input = { productId: item.id, rating: 5, comment: "دیدگاه آزمایشی" };
  for (const userId of [null, user.id, new Types.ObjectId().toString()]) {
    await assert.rejects(submitProductReview(userId, input), { status: 401 });
  }
  await UserModel.updateOne({ _id: user.id }, { $set: { isBlocked: false } });
  await assert.rejects(submitProductReview(user.id, { ...input, productId: new Types.ObjectId().toString() }), { status: 404 });
  assert.equal(await ReviewModel.countDocuments(), 0);
});

test("approval publishes reviews, concurrent moderation keeps ratings correct, and removal cannot reset the one-review limit", async () => {
  const item = await product();
  const user = await UserModel.create({ mobileNumber: "09123456789", name: "کاربر اول" });
  const second = await UserModel.create({ mobileNumber: "09123456788", name: "کاربر دوم" });
  const input = { productId: item.id, rating: 5, comment: "دیدگاه آزمایشی" };
  await submitProductReview(user.id, input);
  await submitProductReview(second.id, { ...input, rating: 1 });
  const reviews = await ReviewModel.find({ productId: item.id });
  await Promise.all(reviews.map((review) => moderateProductReview(review.id, "approve")));
  assert.equal(await ReviewModel.countDocuments({ isApproved: true }), 2);
  assert.equal((await ProductModel.findById(item.id))!.rating, 3);
  const first = reviews.find((review) => String(review.userId) === user.id)!;
  await moderateProductReview(first.id, "reject");
  assert.equal((await ProductModel.findById(item.id))!.rating, 1);
  await assert.rejects(submitProductReview(user.id, input), { status: 409 });
  await moderateProductReview(first.id, "delete");
  await assert.rejects(submitProductReview(user.id, input), { status: 409 });
  await assert.rejects(moderateProductReview(first.id, "approve"), { status: 404 });
  assert.equal((await ReviewModel.findById(first.id))!.isApproved, false);
  await moderateProductReview(reviews.find((review) => review.id !== first.id)!.id, "reject");
  assert.equal((await ProductModel.findById(item.id))!.rating, 0);
});
