import "server-only";

type KavenegarResult = {
  messageId?: string;
  status?: number;
  statusText?: string;
};

const DEFAULT_BASE_URL = "https://api.kavenegar.com/v1";

function configuration() {
  const apiKey = process.env.KAVENEGAR_API_KEY?.trim();
  if (!apiKey) throw new Error("KAVENEGAR_API_KEY is not configured.");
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
      entries?: Array<{ messageid?: number; status?: number; statustext?: string }>;
    } | null;
    if (!response.ok || payload?.return?.status !== 200 || !payload.entries?.[0]) {
      throw new Error(`Kavenegar request failed (${payload?.return?.status ?? response.status}).`);
    }
    const entry = payload.entries[0];
    return {
      messageId: entry.messageid ? String(entry.messageid) : undefined,
      status: entry.status,
      statusText: entry.statustext,
    } satisfies KavenegarResult;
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
  if (!template) throw new Error(`KAVENEGAR_${kind.toUpperCase()}_TEMPLATE is not configured.`);
  return template;
}
