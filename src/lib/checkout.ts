import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { UserModel, IRANIAN_MOBILE_REGEX } from "@/models/User";
import { registerPostpaidTipaxOrder } from "@/lib/services/tipax";
import { getSessionUserId } from "@/lib/auth";
import type { ShippingMethod } from "@/types/order";

export const PACKAGING_FEE = 99_000;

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
  /** Farsi explanation, only set when the order is not paid. */
  message: string | null;
};

function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
}

function normalizeShippingMethod(method: string): ShippingMethod {
  const normalized = method === "tipax_cod" ? "tipax" : method;

  if (!VALID_SHIPPING_METHODS.includes(normalized as ShippingMethod)) {
    throw new Error("Invalid shipping method.");
  }

  return normalized as ShippingMethod;
}

function validateAddress(input: CheckoutAddressInput): CheckoutAddressInput {
  const address = {
    postalCode: assertNonEmptyString(input.postalCode, "postalCode"),
    address: assertNonEmptyString(input.address, "address"),
    city: assertNonEmptyString(input.city, "city"),
    receiverName: assertNonEmptyString(input.receiverName, "receiverName"),
    receiverPhone: assertNonEmptyString(input.receiverPhone, "receiverPhone"),
  };

  if (!/^\d{10}$/.test(address.postalCode)) {
    throw new Error("postalCode must be a 10-digit Iranian postal code.");
  }

  if (!IRANIAN_MOBILE_REGEX.test(address.receiverPhone)) {
    throw new Error("receiverPhone must be a valid Iranian mobile number.");
  }

  return address;
}

export async function resolveCheckoutItem(input: CheckoutItemInput) {
  const productId = assertNonEmptyString(input.productId, "productId");
  const quantity = Number(input.quantity);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new Error(`Invalid quantity for product ${productId}.`);
  }

  const productQuery = Types.ObjectId.isValid(productId)
    ? { _id: productId }
    : { slug: productId };
  const product = await ProductModel.findOne(productQuery);

  if (!product) {
    throw new Error(`Product not found: ${productId}`);
  }

  const finalPrice = Math.round(
    product.price * (1 - product.discountPercent / 100),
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
  const existingUser = await UserModel.findOne({ mobileNumber });

  if (existingUser) {
    return existingUser._id;
  }

  const user = await UserModel.create({
    mobileNumber,
    name: address.receiverName,
    email: null,
    addresses: [address],
  });

  return user._id;
}

export function calculateOrderTotal(
  items: Array<{ price: number; qty: number }>,
  shippingCost: number,
): number {
  const subtotal = items.reduce((total, item) => total + item.price * item.qty, 0);
  return subtotal + shippingCost;
}

/**
 * Rejects the order when a line item asks for more units than the Product
 * document currently has in stock, so we never send an unfulfillable order to
 * ZarinPal.
 */
async function assertSufficientStock(
  items: Array<{ productId: string; name: string; qty: number }>,
): Promise<void> {
  const requestedByProduct = new Map<string, number>();

  for (const item of items) {
    requestedByProduct.set(
      item.productId,
      (requestedByProduct.get(item.productId) ?? 0) + item.qty,
    );
  }

  const products = await ProductModel.find(
    { _id: { $in: [...requestedByProduct.keys()] } },
    { name: 1, stock: 1 },
  ).lean();

  for (const product of products) {
    const requestedQty = requestedByProduct.get(product._id.toString()) ?? 0;
    const availableStock = product.stock ?? 0;

    if (availableStock < requestedQty) {
      throw new Error(
        availableStock > 0
          ? `موجودی «${product.name}» کافی نیست. تنها ${availableStock} عدد در انبار موجود است.`
          : `«${product.name}» در حال حاضر ناموجود است.`,
      );
    }
  }
}

export async function createPendingOrder(input: CreatePendingOrderInput) {
  await connectDB();

  const address = validateAddress(input.address);
  const shippingMethod = normalizeShippingMethod(input.shippingMethod);
  const deliveryDate = assertNonEmptyString(input.deliveryDate, "deliveryDate");
  const deliverySlot = assertNonEmptyString(input.selectedSlot, "selectedSlot");

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("The order must contain at least one item.");
  }

  const items = await Promise.all(input.items.map(resolveCheckoutItem));

  await assertSufficientStock(items);

  const shippingCost = PACKAGING_FEE;
  const totalAmount = calculateOrderTotal(items, shippingCost);
  const authenticatedUserId = await getSessionUserId();
  const userId = authenticatedUserId ?? (await findOrCreateGuestUser(address));

  const order = await OrderModel.create({
    userId,
    items,
    shippingMethod,
    shippingCost,
    totalAmount,
    deliveryDate,
    deliverySlot,
    address,
    discountCode: input.discountCode?.trim() || null,
    paymentStatus: "pending",
    zarinpalAuthority: null,
    zarinpalRefId: null,
    shippingPaymentStatus: null,
    tipaxOrderId: null,
    trackingCode: null,
    status: "processing",
  });

  return order;
}

/**
 * Decrements Product.stock once per paid order. Called only from inside the
 * atomic pending -> paid guard, so it cannot double-decrement. Stock is
 * floored at zero and failures are logged instead of thrown: the customer has
 * already paid, so the order must stay paid.
 */
async function decrementStockForOrderItems(
  items: Array<{ productId: string; qty: number }>,
  orderId: string,
): Promise<void> {
  const quantityByProduct = new Map<string, number>();

  for (const item of items) {
    quantityByProduct.set(
      item.productId,
      (quantityByProduct.get(item.productId) ?? 0) + item.qty,
    );
  }

  for (const [productId, qty] of quantityByProduct) {
    if (!Types.ObjectId.isValid(productId)) continue;

    try {
      const result = await ProductModel.updateOne(
        { _id: productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
      );

      if (!result.modifiedCount) {
        // Stock dropped below the ordered quantity between checkout and
        // payment; zero it out and flag the order for manual follow-up.
        await ProductModel.updateOne(
          { _id: productId, stock: { $gt: 0 } },
          { $set: { stock: 0 } },
        );

        console.error("Insufficient stock while finalizing a paid order", {
          orderId,
          productId,
          qty,
        });
      }
    } catch (error) {
      console.error("Stock decrement failed for a paid order", {
        orderId,
        productId,
        qty,
        error,
      });
    }
  }
}

export async function markOrderPaidAfterZarinPal(input: {
  orderId: string;
  authority: string;
  refId: string | null;
}) {
  await connectDB();

  const existingOrder = await OrderModel.findById(input.orderId);

  if (!existingOrder) {
    throw new Error("Order not found.");
  }

  const paidTransition: Record<string, unknown> = {
    paymentStatus: "paid",
    zarinpalAuthority: input.authority,
  };

  if (input.refId) {
    paidTransition.zarinpalRefId = input.refId;
  }

  // Atomic pending -> paid transition: only the first caller wins, so the
  // side effects below (stock decrement, Tipax booking) can never run twice
  // for the same order even on duplicate callbacks or a manual verify retry.
  const order = await OrderModel.findOneAndUpdate(
    { _id: existingOrder._id, paymentStatus: { $ne: "paid" } },
    { $set: paidTransition },
    { new: true },
  );

  if (!order) {
    const alreadyPaidOrder = await OrderModel.findById(existingOrder._id);

    return {
      alreadyPaid: true,
      orderId: existingOrder._id.toString(),
      shippingPaymentStatus: alreadyPaidOrder?.shippingPaymentStatus ?? null,
      trackingCode: alreadyPaidOrder?.trackingCode ?? null,
      tipaxOrderId: alreadyPaidOrder?.tipaxOrderId ?? null,
    };
  }

  await decrementStockForOrderItems(order.items, order._id.toString());

  const update: Record<string, unknown> = {};

  if (order.shippingMethod === "tipax") {
    try {
      const tipaxResult = await registerPostpaidTipaxOrder({
        orderId: order._id.toString(),
        receiverName: order.address.receiverName,
        receiverPhone: order.address.receiverPhone,
        address: order.address.address,
        postalCode: order.address.postalCode,
        city: order.address.city,
        items: order.items.map((item) => ({
          name: item.name,
          qty: item.qty,
        })),
      });

      update.tipaxOrderId = tipaxResult.tipaxOrderId;
      update.trackingCode = tipaxResult.trackingCode;
      update.shippingPaymentStatus = "POST_PAID_ON_DELIVERY";
    } catch (error) {
      console.error("Tipax order booking failed after payment", {
        orderId: order._id.toString(),
        error,
      });
      update.shippingPaymentStatus = "NEEDS_MANUAL_TIPAX_BOOKING";
    }
  }

  if (Object.keys(update).length > 0) {
    await OrderModel.updateOne({ _id: order._id }, { $set: update });
  }

  return {
    alreadyPaid: false,
    orderId: order._id.toString(),
    shippingPaymentStatus: update.shippingPaymentStatus ?? order.shippingPaymentStatus ?? null,
    trackingCode: update.trackingCode ?? order.trackingCode ?? null,
    tipaxOrderId: update.tipaxOrderId ?? order.tipaxOrderId ?? null,
    needsManualTipaxBooking: update.shippingPaymentStatus === "NEEDS_MANUAL_TIPAX_BOOKING",
  };
}

/** Order fields the payment result is derived from. */
type PaymentResultSource = {
  _id: Types.ObjectId | string;
  paymentStatus?: string | null;
  zarinpalRefId?: string | null;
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
      ? null
      : order.paymentStatus === "paid"
        ? "پرداخت این سفارش هنوز تایید نهایی نشده است. در صورت کسر وجه، مبلغ تا ۷۲ ساعت آینده بازگردانده می‌شود."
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
