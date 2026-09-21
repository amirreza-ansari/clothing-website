export const SHIPPING_METHODS = ["pishtaz", "tipax", "express"] as const;

export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

export const PAYMENT_STATUSES = ["pending", "paid", "failed"] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ORDER_STATUSES = ["processing", "shipped", "delivered", "canceled"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SHIPPING_PAYMENT_STATUSES = [
  "POST_PAID_ON_DELIVERY",
  "NEEDS_MANUAL_TIPAX_BOOKING",
] as const;

export type ShippingPaymentStatus = (typeof SHIPPING_PAYMENT_STATUSES)[number];

/** Order line item; name/price/warranty are snapshots taken at purchase time. */
export interface OrderItem {
  productId: string;
  /** Farsi product name at purchase time. */
  name: string;
  /** Unit price in Tomans at purchase time (after discount). */
  price: number;
  qty: number;
  /** Warranty description at purchase time. */
  warranty: string;
}

/** Shipping address snapshot; copied from the user profile at checkout. */
export interface OrderAddress {
  postalCode: string;
  address: string;
  city: string;
  receiverName: string;
  receiverPhone: string;
}

/** Order as consumed by UI code (serialized, plain JSON). */
export interface Order {
  _id: string;
  userId: string;
  items: OrderItem[];
  shippingMethod: ShippingMethod;
  /** Shipping cost in Tomans. */
  shippingCost: number;
  /** Final amount charged by ZarinPal in Tomans. */
  totalAmount: number;
  /** Selected delivery slot. */
  deliveryDate: string;
  /** Selected delivery time slot, e.g. «15-16». */
  deliverySlot: string;
  address: OrderAddress;
  discountCode: string | null;
  couponId?: string | null;
  discountAmount?: number;
  paymentStatus: PaymentStatus;
  /** ZarinPal payment request authority (set when redirecting to the gateway). */
  zarinpalAuthority: string | null;
  /** ZarinPal reference id (set after successful verification). */
  zarinpalRefId: string | null;
  /** Post-paid courier status, used for Tipax bookings after payment. */
  shippingPaymentStatus: ShippingPaymentStatus | null;
  tipaxOrderId: string | null;
  trackingCode: string | null;
  status: OrderStatus;
  lifecycleVersion?: number;
  reservationStatus?: "held" | "released" | "consumed" | "manual";
  reservationExpiresAt?: string | null;
  paymentReviewRequired?: boolean;
  paymentNextCheckAt?: string | null;
  fulfillmentStatus?: "waiting" | "pending" | "sending" | "complete" | "manual";
  fulfillmentStartedAt?: string | null;
  fulfillmentNextCheckAt?: string | null;
  fulfillmentNote?: string | null;
  createdAt: string;
  updatedAt: string;
}
