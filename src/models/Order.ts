import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model, type Types } from "mongoose";
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  SHIPPING_METHODS,
  SHIPPING_PAYMENT_STATUSES,
} from "@/types/order";
import { IRANIAN_MOBILE_REGEX } from "./User";

const orderItemSchema = new Schema(
  {
    productId: { type: String, required: true, trim: true },
    /** Farsi product name at purchase time. */
    name: { type: String, required: true, trim: true },
    /** Unit price in Tomans at purchase time (after discount). */
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    /** Warranty description at purchase time. */
    warranty: { type: String, required: true, trim: true },
  },
  { _id: false },
);

/** Shipping address snapshot; copied from the user profile at checkout. */
const orderAddressSchema = new Schema(
  {
    postalCode: { type: String, required: true, trim: true, match: /^\d{10}$/ },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    receiverName: { type: String, required: true, trim: true },
    receiverPhone: { type: String, required: true, trim: true, match: IRANIAN_MOBILE_REGEX },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: unknown[]) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },
    shippingMethod: { type: String, required: true, enum: SHIPPING_METHODS },
    /** Shipping cost in Tomans. */
    shippingCost: { type: Number, required: true, min: 0 },
    /** Final amount charged by ZarinPal in Tomans. */
    totalAmount: { type: Number, required: true, min: 0 },
    /** Selected Jalali delivery date, e.g. «1404/06/20». */
    deliveryDate: { type: String, required: true, trim: true },
    /** Selected delivery time slot, e.g. «15-16». */
    deliverySlot: { type: String, required: true, trim: true },
    address: { type: orderAddressSchema, required: true },
    discountCode: { type: String, default: null, trim: true },
    couponId: { type: Schema.Types.ObjectId, ref: "Coupon", default: null },
    /** Coupon reduction in Tomans, fixed at order creation. */
    discountAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "pending" },
    /** ZarinPal payment request authority (set when redirecting to the gateway). */
    zarinpalAuthority: { type: String, default: null },
    /** ZarinPal reference id (set after successful verification). */
    zarinpalRefId: { type: String, default: null },
    /** Post-paid courier status, used for Tipax bookings after payment. */
    shippingPaymentStatus: { type: String, enum: SHIPPING_PAYMENT_STATUSES, default: null },
    tipaxOrderId: { type: String, default: null },
    trackingCode: { type: String, default: null },
    status: { type: String, enum: ORDER_STATUSES, default: "processing" },
    lifecycleVersion: { type: Number, default: 1 },
    reservationStatus: { type: String, enum: ["held", "released", "consumed", "manual"], default: "released" },
    reservationExpiresAt: { type: Date, default: null },
    paymentReviewRequired: { type: Boolean, default: false },
    paymentNextCheckAt: { type: Date, default: null },
    fulfillmentStatus: { type: String, enum: ["waiting", "pending", "sending", "complete", "manual"], default: "waiting" },
    fulfillmentStartedAt: { type: Date, default: null },
    fulfillmentNextCheckAt: { type: Date, default: null },
    fulfillmentNote: { type: String, default: null },
    fulfillmentAudit: { type: [new Schema({ at: Date, action: String, note: String, providerId: String }, { _id: false })], default: [] },
  },
  { timestamps: true },
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index(
  { zarinpalAuthority: 1 },
  { unique: true, partialFilterExpression: { zarinpalAuthority: { $type: "string" } } },
);
orderSchema.index({ paymentStatus: 1, status: 1 });
orderSchema.index({ lifecycleVersion: 1, reservationStatus: 1, reservationExpiresAt: 1 });
orderSchema.index({ paymentStatus: 1, paymentNextCheckAt: 1 });
orderSchema.index({ fulfillmentStatus: 1, fulfillmentStartedAt: 1 });
orderSchema.index({ fulfillmentStatus: 1, fulfillmentNextCheckAt: 1 });

export type OrderDocument = InferSchemaType<typeof orderSchema> & {
  _id: Types.ObjectId;
};

if (mongoose.models.Order && !mongoose.models.Order.schema.path("discountAmount")) mongoose.deleteModel("Order");

export const OrderModel: Model<OrderDocument> =
  mongoose.models.Order ?? mongoose.model<OrderDocument>("Order", orderSchema);
