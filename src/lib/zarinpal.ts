import "server-only";
import ZarinPal from "zarinpal-node-sdk";

const TOMAN_TO_RIAL = 10;

type ZarinPalApiResponse = {
  data?: {
    code?: number;
    message?: string;
    authority?: string;
    ref_id?: number | string;
    card_pan?: string;
    fee?: number;
    fee_type?: string;
  };
  errors?: unknown;
};

export type ZarinPalPaymentRequest = {
  /** Amount in Tomans, matching the rest of the storefront. */
  amount: number;
  callbackUrl: string;
  description: string;
  mobile?: string;
  email?: string;
};

export type ZarinPalVerificationResult = {
  ok: boolean;
  code: number | null;
  message: string;
  alreadyVerified: boolean;
  refId: string | null;
  cardPan: string | null;
  fee: number | null;
};

export class ZarinPalGatewayError extends Error {
  code: number | null;

  constructor(message: string, code: number | null = null) {
    super(message);
    this.name = "ZarinPalGatewayError";
    this.code = code;
  }
}

function getZarinPalClient(): ZarinPal {
  const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();

  if (!merchantId) {
    throw new ZarinPalGatewayError(
      "ZARINPAL_MERCHANT_ID is not configured. Add it to .env.local.",
    );
  }

  const sandbox = process.env.ZARINPAL_SANDBOX !== "false";

  return new ZarinPal({
    merchantId,
    sandbox,
  });
}

function asZarinPalResponse(value: unknown): ZarinPalApiResponse {
  return (value ?? {}) as ZarinPalApiResponse;
}

function toRialAmount(tomanAmount: number): number {
  if (!Number.isFinite(tomanAmount) || tomanAmount < 0) {
    throw new ZarinPalGatewayError("Invalid payment amount.");
  }

  return Math.round(tomanAmount * TOMAN_TO_RIAL);
}

export async function requestZarinPalPayment(
  request: ZarinPalPaymentRequest,
): Promise<{ authority: string; paymentUrl: string }> {
  const zarinpal = getZarinPalClient();
  const response = asZarinPalResponse(
    await zarinpal.payments.create({
      amount: toRialAmount(request.amount),
      callback_url: request.callbackUrl,
      description: request.description,
      mobile: request.mobile,
      email: request.email,
    }),
  );

  const data = response.data;
  const code = data?.code ?? null;
  const authority = data?.authority?.trim();

  if (code !== 100 || !authority) {
    throw new ZarinPalGatewayError(
      data?.message || "ZarinPal could not create the payment request.",
      code,
    );
  }

  return {
    authority,
    paymentUrl: zarinpal.payments.getRedirectUrl(authority),
  };
}

export async function verifyZarinPalPayment(input: {
  /** Amount in Tomans, matching the stored order total. */
  amount: number;
  authority: string;
}): Promise<ZarinPalVerificationResult> {
  const zarinpal = getZarinPalClient();
  const response = asZarinPalResponse(
    await zarinpal.verifications.verify({
      amount: toRialAmount(input.amount),
      authority: input.authority,
    }),
  );

  const data = response.data;
  const code = data?.code ?? null;
  const message = data?.message || "خطا در استعلام تراکنش زرین‌پال.";

  if (code === 100 || code === 101) {
    return {
      ok: true,
      code,
      message,
      alreadyVerified: code === 101,
      refId: data?.ref_id == null ? null : String(data.ref_id),
      cardPan: data?.card_pan ?? null,
      fee: data?.fee ?? null,
    };
  }

  return {
    ok: false,
    code,
    message,
    alreadyVerified: false,
    refId: null,
    cardPan: null,
    fee: null,
  };
}
