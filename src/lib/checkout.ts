import { assertPaymentConfigured } from "@/lib/checkout-availability";
import "server-only";
import { AppError } from "@/lib/errors";
import { Types, type ClientSession } from "mongoose";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { calculateFinalPrice } from "@/lib/price-rounding";
import { UserModel, IRANIAN_MOBILE_REGEX } from "@/models/User";
import { reserveOrder } from "@/lib/payment-lifecycle";
import { ensureFreshDynamicProductPrices } from "@/lib/pricing";
export { markOrderPaidAfterZarinPal } from "@/lib/payment-lifecycle";
import { getSessionUserId } from "@/lib/auth";
import type { ShippingMethod } from "@/types/order";

import { PACKAGING_FEE } from "@/lib/checkout-config";
export { PACKAGING_FEE } from "@/lib/checkout-config";

const VALID_SHIPPING_METHODS: ShippingMethod[] = ["pishtaz", "tipax", "express"];

export type CheckoutItemInput = {
  productId: string;
  quantity: number;
};

export type CheckoutAddressInput = {
  postalCode: string;
  address: string;
  city: string;
  receiverName: string;
  receiverPhone: string;
};

export type CreatePendingOrderInput = {
  items: CheckoutItemInput[];
  address: CheckoutAddressInput;
  shippingMethod: string;
  deliveryDate: string;
  selectedSlot: string;
  serviceType: "express" | "normal";
  isLegalOrder?: boolean;
  discountCode?: string | null;
  email?: string | null;
};

/** Authoritative payment state of an order, resolved from MongoDB. */
export type OrderPaymentResult = {
  isPaid: boolean;
  orderId: string | null;
  refId: string | null;
  /** Farsi payment failure or fulfillment review explanation. */
  message: string | null;
};

function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`وارد کردن ${fieldName} الزامی است.`);
  }

  return value.trim();
}

function normalizeShippingMethod(method: string): ShippingMethod {
  const normalized = method === "tipax_cod" ? "tipax" : method;

  if (!VALID_SHIPPING_METHODS.includes(normalized as ShippingMethod)) {
    throw new AppError("روش ارسال نامعتبر است.");
  }

  return normalized as ShippingMethod;
}

function validateAddress(input: CheckoutAddressInput): CheckoutAddressInput {
  if (!input || typeof input !== "object") throw new AppError("نشانی تحویل الزامی است.");
  const address = {
    postalCode: assertNonEmptyString(input.postalCode, "کد پستی"),
    address: assertNonEmptyString(input.address, "نشانی"),
    city: assertNonEmptyString(input.city, "شهر"),
    receiverName: assertNonEmptyString(input.receiverName, "نام گیرنده"),
    receiverPhone: assertNonEmptyString(input.receiverPhone, "شماره تلفن گیرنده"),
  };

  if (!/^\d{10}$/.test(address.postalCode)) {
    throw new AppError("کد پستی باید ۱۰ رقم باشد.");
  }

  if (!IRANIAN_MOBILE_REGEX.test(address.receiverPhone)) {
    throw new AppError("شماره تلفن گیرنده معتبر نیست.");
  }

  return address;
}

export async function resolveCheckoutItem(input: CheckoutItemInput, session?: ClientSession) {
  if (!input || typeof input !== "object") throw new AppError("اطلاعات محصول نامعتبر است.");
  const productId = assertNonEmptyString(input.productId, "شناسه محصول");
  const quantity = Number(input.quantity);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new AppError("تعداد محصول باید بین ۱ و ۹۹ باشد.");
  }

  const productQuery = Types.ObjectId.isValid(productId)
    ? { _id: productId }
    : { slug: productId };
  const product = await (session ? ProductModel.findOne(productQuery).session(session) : ProductModel.findOne(productQuery));

  if (!product) {
    throw new AppError("محصول موردنظر یافت نشد.", 404);
  }

  const finalPrice = calculateFinalPrice(
    product.price, product.discountPercent, product.pricing?.roundingZeros ?? 0,
  );

  return {
    productId: product._id.toString(),
    name: product.name,
    price: finalPrice,
    qty: quantity,
    warranty: product.warranty,
  };
}

async function findOrCreateGuestUser(address: CheckoutAddressInput): Promise<Types.ObjectId> {
  const mobileNumber = address.receiverPhone;
  const user = await UserModel.findOneAndUpdate({ mobileNumber }, {
    $setOnInsert: { mobileNumber, name: address.receiverName, email: null, addresses: [address] },
  }, { upsert: true, returnDocument: "after", runValidators: true });

  return user._id;
}

export function calculateOrderTotal(
  items: Array<{ price: number; qty: number }>,
  shippingCost: number,
): number {
  const subtotal = items.reduce((total, item) => total + item.price * item.qty, 0);
  return subtotal + shippingCost;
}

export async function createPendingOrder(input: CreatePendingOrderInput) {
  assertPaymentConfigured();
  if (!input || typeof input !== "object") throw new AppError("اطلاعات سفارش نامعتبر است.");
  for (const value of [input.email, input.discountCode]) {
    if (value != null && typeof value !== "string") throw new AppError("اطلاعات سفارش نامعتبر است.");
  }

  const address = validateAddress(input.address);
  const shippingMethod = normalizeShippingMethod(input.shippingMethod);
  const deliveryDate = assertNonEmptyString(input.deliveryDate, "تاریخ تحویل");
  const deliverySlot = assertNonEmptyString(input.selectedSlot, "بازه تحویل");

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new AppError("سبد خرید خالی است.");
  }

  if (input.items.length > 100) throw new AppError("تعداد اقلام سفارش بیش از حد مجاز است.");
  await connectDB();

  const shippingCost = PACKAGING_FEE;
  await ensureFreshDynamicProductPrices();
  const authenticatedUserId = await getSessionUserId();
  const userId = authenticatedUserId ?? (await findOrCreateGuestUser(address));

  const order = await reserveOrder(input.items, resolveCheckoutItem, {
    userId,
    shippingMethod,
    shippingCost,
    deliveryDate,
    deliverySlot,
    address,
    discountCode: input.discountCode?.trim() || null,
    paymentStatus: "pending",
    zarinpalAuthority: null,
    zarinpalRefId: null,
    shippingPaymentStatus: shippingMethod === "tipax" ? "POST_PAID_ON_DELIVERY" : null,
    trackingCode: null,
    status: "processing",
  });

  return order;
}

/** Order fields the payment result is derived from. */
type PaymentResultSource = {
  _id: Types.ObjectId | string;
  paymentStatus?: string | null;
  zarinpalRefId?: string | null;
  fulfillmentStatus?: string | null;
} | null;

/**
 * Pure decision step: an order counts as paid only when it is stored as `paid`
 * *and* carries the ZarinPal reference id produced by a verified transaction.
 */
export function derivePaymentResult(order: PaymentResultSource): OrderPaymentResult {
  if (!order) {
    return {
      isPaid: false,
      orderId: null,
      refId: null,
      message: "سفارشی برای این تراکنش پیدا نشد.",
    };
  }

  const isPaid = order.paymentStatus === "paid" && Boolean(order.zarinpalRefId);

  return {
    isPaid,
    orderId: order._id.toString(),
    refId: isPaid ? (order.zarinpalRefId ?? null) : null,
    message: isPaid
      ? (order.fulfillmentStatus === "manual" ? "پرداخت تأیید شده است؛ آماده‌سازی سفارش نیاز به بررسی دارد. شناسه سفارش را برای پیگیری نگه دارید." : null)
      : order.paymentStatus === "paid"
        ? "پرداخت این سفارش هنوز تأیید نهایی نشده است. پیش از پرداخت دوباره، وضعیت تراکنش را پیگیری کنید."
        : "پرداخت این سفارش انجام نشده است.",
  };
}

/**
 * Server-side source of truth for the payment result page. Success is derived
 * from the stored order, never from a query parameter, so the success state
 * cannot be spoofed by visiting the URL directly.
 */
export async function getOrderPaymentResult(
  orderId: string | undefined,
): Promise<OrderPaymentResult> {
  const trimmedOrderId = orderId?.trim();

  if (!trimmedOrderId || !Types.ObjectId.isValid(trimmedOrderId)) {
    return derivePaymentResult(null);
  }

  try {
    await connectDB();

    const order = await OrderModel.findById(trimmedOrderId, {
      paymentStatus: 1,
      zarinpalRefId: 1,
      fulfillmentStatus: 1,
    }).lean();

    return derivePaymentResult(order);
  } catch (error) {
    console.error("Reading the order payment result failed", {
      orderId: trimmedOrderId,
      error,
    });

    return {
      isPaid: false,
      orderId: null,
      refId: null,
      message: "بررسی وضعیت پرداخت با خطا مواجه شد. لطفا دوباره تلاش کنید.",
    };
  }
}
