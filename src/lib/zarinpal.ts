import "server-only";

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

function getGatewayConfig() {
  const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();
  if (!merchantId) throw new ZarinPalGatewayError("ZarinPal is not configured.");
  const sandbox = process.env.ZARINPAL_SANDBOX !== "false";
  return { merchantId, sandbox, baseUrl: sandbox ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com" };
}

async function gatewayRequest(action: "request" | "verify", payload: Record<string, unknown>) {
  const { merchantId, baseUrl } = getGatewayConfig();
  try {
    const response = await fetch(`${baseUrl}/pg/v4/payment/${action}.json`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ merchant_id: merchantId, ...payload }),
      signal: AbortSignal.timeout(20_000), cache: "no-store",
    });
    const data = asZarinPalResponse(await response.json());
    const error = gatewayError(data);
    // Business rejections use `errors`, often with HTTP 400/422. Outages remain retryable.
    if (!response.ok && !(response.status >= 400 && response.status < 500 && response.status !== 429 && error)) {
      throw new ZarinPalGatewayError("Gateway request failed.", error?.code);
    }
    return data;
  } catch (error) {
    if (error instanceof ZarinPalGatewayError) throw error;
    throw new ZarinPalGatewayError("Gateway is unavailable.");
  }
}

function asZarinPalResponse(value: unknown): ZarinPalApiResponse {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ZarinPalGatewayError("Invalid gateway response.");
  }
  return value as ZarinPalApiResponse;
}

function gatewayError(response: ZarinPalApiResponse): { code: number; message: string } | null {
  const error = response.errors;
  if (!error || typeof error !== "object" || !("code" in error) ||
    typeof error.code !== "number" || error.code >= 0) return null;
  const message = "message" in error && typeof error.message === "string"
    ? error.message : "ZarinPal rejected the payment.";
  const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();
  return { code: error.code, message: merchantId ? message.replaceAll(merchantId, "[redacted]") : message };
}

function toRialAmount(tomanAmount: number): number {
  if (!Number.isSafeInteger(tomanAmount) || tomanAmount <= 0 || !Number.isSafeInteger(tomanAmount * TOMAN_TO_RIAL)) {
    throw new ZarinPalGatewayError("Invalid payment amount.");
  }

  return Math.round(tomanAmount * TOMAN_TO_RIAL);
}

export async function requestZarinPalPayment(
  request: ZarinPalPaymentRequest,
): Promise<{ authority: string; paymentUrl: string }> {
  const { sandbox, baseUrl } = getGatewayConfig();
  const response = asZarinPalResponse(
    await gatewayRequest("request", {
      amount: toRialAmount(request.amount),
      callback_url: request.callbackUrl,
      description: request.description,
      // Sandbox accepts contact metadata but its StartPay page then returns HTTP 500
      // (verified September 28, 2026). Keep optional contact data on live payments only.
      ...(!sandbox ? { metadata: { mobile: request.mobile, email: request.email } } : {}),
    }),
  );

  const data = response.data;
  const error = gatewayError(response);
  const code = error?.code ?? data?.code ?? null;
  const authority = typeof data?.authority === "string" ? data.authority.trim() : "";

  if (code !== 100 || !authority) {
    throw new ZarinPalGatewayError(
      error?.message || "ZarinPal could not create the payment request.",
      code,
    );
  }

  return {
    authority,
    paymentUrl: `${baseUrl}/pg/StartPay/${encodeURIComponent(authority)}`,
  };
}

export async function verifyZarinPalPayment(input: {
  /** Amount in Tomans, matching the stored order total. */
  amount: number;
  authority: string;
}): Promise<ZarinPalVerificationResult> {
  const response = asZarinPalResponse(
    await gatewayRequest("verify", {
      amount: toRialAmount(input.amount),
      authority: input.authority,
    }),
  );

  const data = response.data;
  const code = gatewayError(response)?.code ?? data?.code ?? null;
  const message = "پرداخت هنوز توسط زرین‌پال تأیید نشده است. دوباره وضعیت سفارش را بررسی کنید.";

  if ((code === 100 || code === 101) && data?.ref_id != null && String(data.ref_id).trim() && String(data.ref_id) !== "0") {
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
