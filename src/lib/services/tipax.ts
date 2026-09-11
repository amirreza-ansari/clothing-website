import "server-only";

const TIPAX_BASE_URL = process.env.TIPAX_BASE_URL ?? "https://omtestapi.tipax.ir";

type TipaxTokenCache = {
  token: string;
  expiresAt: number;
};

let cachedToken: TipaxTokenCache | null = null;

export type TipaxDeliveryDate = {
  dayName: string;
  dayNumber: string;
  monthName: string;
  fullDate: string;
};

export type TipaxPostpaidOrderItem = {
  name: string;
  qty: number;
};

export type TipaxPostpaidOrderInput = {
  orderId: string | number;
  receiverName: string;
  receiverPhone: string;
  address: string;
  postalCode: string;
  city: string;
  weightGrams?: number;
  items?: TipaxPostpaidOrderItem[];
};

const TEHRAN_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Tehran",
  weekday: "short",
});

const PERSIAN_DAY_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const PERSIAN_DAY_NUMBER_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  day: "numeric",
});

const JALALI_DATE_FORMATTER = new Intl.DateTimeFormat("en-US-u-ca-persian", {
  timeZone: "Asia/Tehran",
  calendar: "persian",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function partValue(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((part) => part.type === type)?.value ?? "";
}

function formatJalaliDeliveryDate(date: Date): TipaxDeliveryDate {
  const displayParts = PERSIAN_DAY_FORMATTER.formatToParts(date);
  const dateParts = JALALI_DATE_FORMATTER.formatToParts(date);
  const year = partValue(dateParts, "year");
  const month = partValue(dateParts, "month");
  const day = partValue(dateParts, "day");

  return {
    dayName: partValue(displayParts, "weekday"),
    dayNumber: PERSIAN_DAY_NUMBER_FORMATTER.format(date),
    monthName: partValue(displayParts, "month"),
    fullDate: `${year}/${month}/${day}`,
  };
}

export function getAvailableDeliveryDates(count = 3): TipaxDeliveryDate[] {
  const dates: TipaxDeliveryDate[] = [];
  let cursor = new Date();

  while (dates.length < Math.max(0, count)) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    if (TEHRAN_WEEKDAY_FORMATTER.format(cursor) === "Fri") continue;
    dates.push(formatJalaliDeliveryDate(cursor));
  }

  return dates;
}

function getBaseUrl(): string {
  return TIPAX_BASE_URL.replace(/\/+$/, "");
}

function readPath(source: unknown, path: string): unknown {
  let value = source;

  for (const segment of path.split(".")) {
    if (!value || typeof value !== "object" || !(segment in value)) return undefined;
    value = (value as Record<string, unknown>)[segment];
  }

  return value;
}

function pickString(source: unknown, paths: string[]): string | undefined {
  for (const path of paths) {
    const value = readPath(source, path);
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }

  return undefined;
}

function pickNumber(source: unknown, paths: string[]): number | undefined {
  for (const path of paths) {
    const value = readPath(source, path);
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return undefined;
}

async function requestTipax<T>(
  path: string,
  body: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let payload: unknown = {};

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`Tipax API returned an invalid response (${response.status}).`);
    }
  }

  if (!response.ok) {
    const message =
      pickString(payload, ["message", "error", "errorMessage", "data.message"]) ??
      `HTTP ${response.status}`;
    throw new Error(`Tipax API request failed: ${message}`);
  }

  return payload as T;
}

async function getTipaxToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now) return cachedToken.token;

  const username = process.env.TIPAX_USERNAME;
  const password = process.env.TIPAX_PASSWORD;
  const apiKey = process.env.TIPAX_API_KEY;

  if (!username || !password || !apiKey) {
    throw new Error("Tipax credentials are not configured.");
  }

  const payload = await requestTipax<unknown>("/api/OM/v3/Account/token", {
    username,
    password,
    apiKey,
  });

  const token = pickString(payload, [
    "token",
    "accessToken",
    "access_token",
    "data.token",
    "data.accessToken",
    "data.access_token",
  ]);

  if (!token) throw new Error("Tipax authentication failed: token not found in response.");

  const expiresInSeconds =
    pickNumber(payload, ["expiresIn", "expires_in", "data.expiresIn", "data.expires_in"]) ?? 900;

  cachedToken = {
    token,
    expiresAt: now + Math.max(60, expiresInSeconds) * 1000,
  };

  return token;
}

export async function registerPostpaidTipaxOrder(
  orderData: TipaxPostpaidOrderInput,
): Promise<{ tipaxOrderId: string; trackingCode: string }> {
  const token = await getTipaxToken();

  const payload: Record<string, unknown> = {
    apiKey: process.env.TIPAX_API_KEY,
    paymentType: 20,
    packType: 20,
    pickupType: 10,
    deliveryTypeId: 10,
    secondaryTraceCode: String(orderData.orderId),
    receiverName: orderData.receiverName,
    receiverPhone: orderData.receiverPhone,
    receiverAddress: orderData.address,
    receiverPostalCode: orderData.postalCode,
    receiverCity: orderData.city,
    orderWeight: orderData.weightGrams ?? 1000,
    orderContent:
      orderData.items?.map((item) => `${item.name} (${item.qty})`).join("، ") ||
      "کالای لپ‌تاپ",
  };

  const result = await requestTipax<unknown>("/api/OM/v3/Orders", payload, token);

  const tipaxOrderId = pickString(result, [
    "tipaxOrderId",
    "orderId",
    "id",
    "data.tipaxOrderId",
    "data.orderId",
    "data.id",
  ]);

  if (!tipaxOrderId) throw new Error("Tipax order registration failed: missing order identifier.");

  const trackingCode =
    pickString(result, [
      "trackingCode",
      "trackingNo",
      "trackingNumber",
      "data.trackingCode",
      "data.trackingNo",
      "data.trackingNumber",
    ]) ?? "";

  return { tipaxOrderId, trackingCode };
}
