import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { derivePaymentResult, resolveCheckoutItem } from "../src/lib/checkout";
import { ProductModel } from "../src/models/Product";

test("rejects a demo product with a forged client price", async () => {
  const originalFindOne = ProductModel.findOne;
  ProductModel.findOne = (async () => null) as typeof ProductModel.findOne;

  try {
    await assert.rejects(
      resolveCheckoutItem({
        productId: "demo-asus-fx506hf-f15",
        quantity: 1,
        name: "لپ‌تاپ جعلی",
        warranty: "گارانتی جعلی",
        price: 1,
      } as Parameters<typeof resolveCheckoutItem>[0] & {
        name: string;
        warranty: string;
        price: number;
      }),
      /محصول موردنظر یافت نشد/,
    );
  } finally {
    ProductModel.findOne = originalFindOne;
  }
});

test("reports failure when no order backs the payment result", () => {
  const result = derivePaymentResult(null);

  assert.equal(result.isPaid, false);
  assert.equal(result.orderId, null);
  assert.equal(result.refId, null);
});

test("reports failure for a pending order even when the URL claims success", () => {
  const orderId = new Types.ObjectId();
  const result = derivePaymentResult({
    _id: orderId,
    paymentStatus: "pending",
    zarinpalRefId: null,
  });

  assert.equal(result.isPaid, false);
  assert.equal(result.refId, null);
  assert.equal(result.message, "پرداخت این سفارش انجام نشده است.");
});

test("does not report success for a paid order without a ZarinPal ref id", () => {
  const result = derivePaymentResult({
    _id: new Types.ObjectId(),
    paymentStatus: "paid",
    zarinpalRefId: null,
  });

  assert.equal(result.isPaid, false);
  assert.equal(result.refId, null);
});

test("reports success only for a paid order carrying a ZarinPal ref id", () => {
  const orderId = new Types.ObjectId();
  const result = derivePaymentResult({
    _id: orderId,
    paymentStatus: "paid",
    zarinpalRefId: "123456789",
  });

  assert.equal(result.isPaid, true);
  assert.equal(result.orderId, orderId.toString());
  assert.equal(result.refId, "123456789");
  assert.equal(result.message, null);
});

test("recomputes order line price from the Product document", async () => {
  const productId = new Types.ObjectId();
  const originalFindOne = ProductModel.findOne;
  ProductModel.findOne = (async () => ({
    _id: productId,
    name: "لپ‌تاپ ایسوس مدل TUF Gaming F15",
    price: 50_000_000,
    discountPercent: 10,
    warranty: "گارانتی اصلی ۲۴ ماهه",
  })) as typeof ProductModel.findOne;

  try {
    assert.deepEqual(
      await resolveCheckoutItem({
        productId: productId.toString(),
        quantity: 2,
        name: "نام جعلی",
        warranty: "گارانتی جعلی",
        price: 1,
      } as Parameters<typeof resolveCheckoutItem>[0] & {
        name: string;
        warranty: string;
        price: number;
      }),
      {
        productId: productId.toString(),
        name: "لپ‌تاپ ایسوس مدل TUF Gaming F15",
        price: 45_000_000,
        qty: 2,
        warranty: "گارانتی اصلی ۲۴ ماهه",
      },
    );
  } finally {
    ProductModel.findOne = originalFindOne;
  }
});


test("paid orders awaiting fulfillment review still report payment success with a clear explanation", () => {
  const result = derivePaymentResult({ _id: new Types.ObjectId(), paymentStatus: "paid", zarinpalRefId: "123", fulfillmentStatus: "manual" });
  assert.equal(result.isPaid, true);
  assert.match(result.message!, /آماده‌سازی سفارش نیاز به بررسی دارد/);
});

test("checkout charges the rounded discounted unit price from the database", async (t) => {
  const product = new ProductModel({ price: 98743500, discountPercent: 7,
    name: "محصول گرد شده", warranty: "اصالت کالا", pricing: { roundingZeros: 2 } });
  t.mock.method(ProductModel, "findOne", async () => product);
  const item = await resolveCheckoutItem({ productId: String(product._id), quantity: 3 });
  assert.equal(item.price, 91831500);
  assert.equal(item.qty, 3);
});
