import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import { resolveCheckoutItem } from "../src/lib/checkout";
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
      /Product not found: demo-asus-fx506hf-f15/,
    );
  } finally {
    ProductModel.findOne = originalFindOne;
  }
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
