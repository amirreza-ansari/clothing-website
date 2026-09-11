import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { OrderModel } from "@/models/Order";
import { ProductModel } from "@/models/Product";
import { UserModel, IRANIAN_MOBILE_REGEX } from "@/models/User";
import { registerPostpaidTipaxOrder } from "@/lib/services/tipax";
import type { ShippingMethod } from "@/types/order";

export const PACKAGING_FEE = 99_000;

const VALID_SHIPPING_METHODS: ShippingMethod[] = ["pishtaz", "tipax", "express"];

export type CheckoutItemInput = {
  productId: string;
  name?: string;
  warranty?: string;
  price?: number;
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

async function resolveCheckoutItem(input: CheckoutItemInput) {
  const productId = assertNonEmptyString(input.productId, "productId");
  const quantity = Number(input.quantity);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new Error(`Invalid quantity for product ${productId}.`);
  }

  const productQuery = Types.ObjectId.isValid(productId)
    ? { _id: productId }
    : { slug: productId };
  const product = await ProductModel.findOne(productQuery);

  if (product) {
    const finalPrice = Math.round(product.price * (1 - product.discountPercent / 100));

    return {
      productId: product._id.toString(),
      name: product.name,
      price: finalPrice,
      qty: quantity,
      warranty: product.warranty,
    };
  }

  const isDemoProduct = productId.startsWith("demo-");
  const snapshotPrice = Number(input.price);

  if (
    !isDemoProduct ||
    !Number.isFinite(snapshotPrice) ||
    snapshotPrice < 0 ||
    !input.name?.trim() ||
    !input.warranty?.trim()
  ) {
    throw new Error(`Product not found: ${productId}`);
  }

  return {
    productId,
    name: input.name.trim(),
    price: Math.round(snapshotPrice),
    qty: quantity,
    warranty: input.warranty.trim(),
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
  const shippingCost = PACKAGING_FEE;
  const totalAmount = calculateOrderTotal(items, shippingCost);
  const userId = await findOrCreateGuestUser(address);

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

export async function markOrderPaidAfterZarinPal(input: {
  orderId: string;
  authority: string;
  refId: string | null;
}) {
  await connectDB();

  const order = await OrderModel.findById(input.orderId);

  if (!order) {
    throw new Error("Order not found.");
  }

  if (order.paymentStatus === "paid") {
    return {
      alreadyPaid: true,
      orderId: order._id.toString(),
      shippingPaymentStatus: order.shippingPaymentStatus,
      trackingCode: order.trackingCode,
      tipaxOrderId: order.tipaxOrderId,
    };
  }

  const update: Record<string, unknown> = {
    paymentStatus: "paid",
    zarinpalAuthority: input.authority,
  };

  if (input.refId) {
    update.zarinpalRefId = input.refId;
  }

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

  await OrderModel.updateOne({ _id: order._id }, { $set: update });

  return {
    alreadyPaid: false,
    orderId: order._id.toString(),
    shippingPaymentStatus: update.shippingPaymentStatus ?? order.shippingPaymentStatus ?? null,
    trackingCode: update.trackingCode ?? order.trackingCode ?? null,
    tipaxOrderId: update.tipaxOrderId ?? order.tipaxOrderId ?? null,
    needsManualTipaxBooking: update.shippingPaymentStatus === "NEEDS_MANUAL_TIPAX_BOOKING",
  };
}
