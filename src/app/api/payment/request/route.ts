import { assertCheckoutEnabled, assertPaymentConfigured } from "@/lib/checkout-availability";
import "server-only";
import { apiError } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { createPendingOrder, type CreatePendingOrderInput } from "@/lib/checkout";
import { OrderModel } from "@/models/Order";
import { releaseFailedPaymentReservation } from "@/lib/payment-lifecycle";
import {
  requestZarinPalPayment,
  ZarinPalGatewayError,
} from "@/lib/zarinpal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaymentRequestBody = CreatePendingOrderInput;

function readRequestBody(value: unknown): PaymentRequestBody {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid payment request.");
  }

  return value as PaymentRequestBody;
}

export async function POST(request: Request) {
  try {
    assertCheckoutEnabled();
    let body: PaymentRequestBody;

    try {
      body = readRequestBody(await request.json());
    } catch {
      return NextResponse.json({ error: "اطلاعات ارسالی معتبر نیست." }, { status: 400 });
    }

    if (!body.address || !Array.isArray(body.items) || !body.items.length) {
      return NextResponse.json({ error: "سبد خرید و نشانی تحویل الزامی است." }, { status: 400 });
    }
    // Validate gateway configuration before reserving any stock.
    assertPaymentConfigured();
    const configuredOrigin = process.env.APP_BASE_URL;
    if (process.env.NODE_ENV === "production" && !configuredOrigin) throw new ZarinPalGatewayError("APP_BASE_URL is not configured.");
    const baseUrl = new URL(configuredOrigin || request.url);
    if (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:") throw new ZarinPalGatewayError("APP_BASE_URL must use HTTPS.");
    const origin = baseUrl.origin;
    const order = await createPendingOrder(body);
    const callbackUrl = `${origin}/api/payment/callback`;

    let payment;
    try {
      payment = await requestZarinPalPayment({
        amount: order.totalAmount,
        callbackUrl,
        description: `پرداخت سفارش ${order._id.toString()} لپ ایران`,
        mobile: order.address.receiverPhone,
        email: body.email?.trim() || undefined,
      });
    } catch (error) {
      try {
        await releaseFailedPaymentReservation(order.id);
      } catch {
        // The expiration worker can still release the hold if cleanup fails.
        console.error("Failed to release payment reservation", { orderId: order.id });
      }
      throw error;
    }

    await OrderModel.updateOne(
      { _id: order._id },
      { $set: { zarinpalAuthority: payment.authority } },
    );

    return NextResponse.json({
      ok: true,
      orderId: order._id.toString(),
      authority: payment.authority,
      paymentUrl: payment.paymentUrl,
    });
  } catch (error) {
    if (error instanceof ZarinPalGatewayError) {
      console.error("Payment gateway request failed", error);
      return NextResponse.json(
        {
          error: "ارتباط با درگاه پرداخت برقرار نشد. کمی بعد دوباره تلاش کنید.",
          gatewayCode: error.code,
        },
        { status: 502 },
      );
    }

    return apiError(error, "Payment request");
  }
}
