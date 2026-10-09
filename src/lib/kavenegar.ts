import "server-only";

type KavenegarResult = {
  messageId?: string;
  status?: number;
  statusText?: string;
};

const DEFAULT_BASE_URL = "https://api.kavenegar.com/v1";

/** Safe to log: never includes the provider URL, API key, receptor or message. */
export class KavenegarError extends Error {
  constructor(public readonly status: number | "network" | "timeout" | "configuration") {
    super(`Kavenegar request failed (${status}).`);
    this.name = "KavenegarError";
  }
}

function configuration() {
  const apiKey = process.env.KAVENEGAR_API_KEY?.trim();
  if (!apiKey) throw new KavenegarError("configuration");
  return { apiKey, baseUrl: (process.env.KAVENEGAR_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, "") };
}

async function callKavenegar(path: string, values: Record<string, string>) {
  const { apiKey, baseUrl } = configuration();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${baseUrl}/${apiKey}/${path}.json`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(values),
      signal: controller.signal,
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => null)) as {
      return?: { status?: number; message?: string };
      entries?: Array<{ messageid?: number | string; status?: number; statustext?: string }>;
    } | null;
    if (!response.ok || payload?.return?.status !== 200 || !payload.entries?.[0]) {
      throw new KavenegarError(payload?.return?.status ?? response.status);
    }
    const entry = payload.entries[0];
    if (!entry.messageid || !/^\d+$/.test(String(entry.messageid)) || [6, 11, 13, 14, 100].includes(entry.status ?? 0)) {
      throw new KavenegarError(entry.status ?? response.status);
    }
    return {
      messageId: entry.messageid ? String(entry.messageid) : undefined,
      status: entry.status,
      statusText: entry.statustext,
    } satisfies KavenegarResult;
  } catch (error) {
    if (error instanceof KavenegarError) throw error;
    throw new KavenegarError(controller.signal.aborted ? "timeout" : "network");
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendTemplateSms(input: {
  receptor: string;
  template: string;
  token?: string;
  token2?: string;
  token3?: string;
}) {
  return callKavenegar("verify/lookup", {
    receptor: input.receptor,
    template: input.template,
    ...(input.token ? { token: input.token } : {}),
    ...(input.token2 ? { token2: input.token2 } : {}),
    ...(input.token3 ? { token3: input.token3 } : {}),
    type: "sms",
  });
}

export function kavenegarTemplate(kind: "otp" | "paid" | "shipped" | "delivered") {
  const names = {
    otp: process.env.KAVENEGAR_OTP_TEMPLATE,
    paid: process.env.KAVENEGAR_ORDER_PAID_TEMPLATE,
    shipped: process.env.KAVENEGAR_ORDER_SHIPPED_TEMPLATE,
    delivered: process.env.KAVENEGAR_ORDER_DELIVERED_TEMPLATE,
  };
  const template = names[kind]?.trim();
  if (!template) throw new KavenegarError("configuration");
  return template;
}
