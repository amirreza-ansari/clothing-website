import "server-only";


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
  valueToman: number;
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
  return (process.env.TIPAX_BASE_URL ?? "https://omtestapi.tipax.ir").replace(/\/+$/, "");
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

export class TipaxApiError extends Error {
  constructor(public readonly status: number, public readonly operation: string) {
    super(`Tipax ${operation} failed (HTTP ${status}).`);
    this.name = "TipaxApiError";
  }
}

async function requestTipax<T>(path: string, body?: Record<string, unknown>, token?: string): Promise<T> {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    method: body ? "POST" : "GET",
    signal: AbortSignal.timeout(20_000), cache: "no-store",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  // Never log provider error bodies, which can contain recipient data or credentials.
  if (!response.ok) throw new TipaxApiError(response.status, path.split("/").slice(0, 6).join("/"));
  try { return await response.json() as T; }
  catch { throw new TipaxApiError(response.status, "invalid response"); }
}

export async function getTipaxToken(): Promise<string> {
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
    expiresAt: now + Math.max(0, expiresInSeconds - 30) * 1000,
  };

  return token;
}

type ParcelProfile = {
  weight: number; length: number; width: number; height: number;
  packingId: number; packageContentId: number; serviceId: number;
  maxItems: number; valueMultiplier: 1 | 10;
};

export function getTipaxParcelConfig() {
  const originId = Number(process.env.TIPAX_ORIGIN_ADDRESS_ID);
  if (!Number.isSafeInteger(originId) || originId <= 0) throw new Error("TIPAX_ORIGIN_ADDRESS_ID is not configured.");
  const profile = JSON.parse(process.env.TIPAX_PACKAGE_PROFILE || "{}") as ParcelProfile;
  for (const field of ["weight", "length", "width", "height", "packingId", "packageContentId", "serviceId", "maxItems"] as const) {
    if (!Number.isFinite(profile[field]) || profile[field] <= 0) throw new Error("TIPAX_PACKAGE_PROFILE is incomplete.");
  }
  for (const field of ["packingId", "packageContentId", "serviceId", "maxItems"] as const) {
    if (!Number.isSafeInteger(profile[field])) throw new Error("Tipax parcel identifiers must be integers.");
  }
  if (profile.valueMultiplier !== 1 && profile.valueMultiplier !== 10) throw new Error("Configure Tipax declared-value units explicitly.");
  return { originId, profile };
}

function normalizeCity(value: string) {
  return value.trim().replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s\u200c]+/g, " ");
}

export async function registerPostpaidTipaxOrder(orderData: TipaxPostpaidOrderInput): Promise<{ tipaxOrderId: string; trackingCode: string }> {
  const { originId, profile } = getTipaxParcelConfig();
  const count = orderData.items?.reduce((sum, item) => sum + item.qty, 0) ?? 1;
  if (count > profile.maxItems) throw new Error("Order needs an individually measured parcel before booking.");
  const packageValue = orderData.valueToman * profile.valueMultiplier;
  if (!Number.isSafeInteger(packageValue) || packageValue <= 0) throw new Error("Invalid Tipax declared value.");
  const token = await getTipaxToken();
  const cities = await requestTipax<Array<{ id: number; title: string }>>(`/api/OM/v3/Cities?title=${encodeURIComponent(orderData.city)}`, undefined, token);
  if (!Array.isArray(cities)) throw new Error("Invalid Tipax city response.");
  const matches = cities.filter(city => typeof city.title === "string" && normalizeCity(city.title) === normalizeCity(orderData.city));
  if (matches.length !== 1 || !Number.isSafeInteger(matches[0].id)) throw new Error("Tipax destination city is missing or ambiguous.");
  const beneficiary = { fullName: orderData.receiverName, mobile: orderData.receiverPhone };
  // Contract: staging /swagger/v3/swagger.json, OmOrderWithOriginAddressCuDto.
  const result = await requestTipax<unknown>("/api/OM/v3/Orders/WithPreDefinedOrigin", {
    secondaryTraceCode: String(orderData.orderId),
    packages: [{
      originId, destination: { cityId: matches[0].id, fullAddress: orderData.address, postalCode: orderData.postalCode, beneficiary },
      receiver: beneficiary, weight: profile.weight, length: profile.length, width: profile.width, height: profile.height,
      packingId: profile.packingId, packageContentId: profile.packageContentId, serviceId: profile.serviceId,
      packageValue, packType: 20, paymentType: 20, pickupType: 10, distributionType: 10,
      description: orderData.items?.map(item => `${item.name} (${item.qty})`).join("، ") || "لپ‌تاپ",
    }],
  }, token);
  const tipaxOrderId = pickString(result, ["orderId"]);
  const trackingCodes = readPath(result, "trackingCodes");
  const trackingCode = pickString(result, ["trackingCodes.0"]);
  if (!tipaxOrderId || !trackingCode || !Array.isArray(trackingCodes) || trackingCodes.length !== 1) throw new Error("Tipax booking response is incomplete; reconcile before retrying.");
  return { tipaxOrderId, trackingCode };
}

/** Read-only provider lookup. An empty result is never permission to resend. */
export async function findTipaxOrderByReference(orderId: string) {
  const token = await getTipaxToken();
  const result = await requestTipax<unknown>(`/api/OM/v3/Tracking/BySecondaryTraceCode/${encodeURIComponent(orderId)}`, {}, token);
  if (!Array.isArray(result)) throw new Error("Invalid Tipax reconciliation response.");
  const matches = result.filter(item => item?.secondaryTraceCode === orderId && item?.orderId && item?.trackingCode);
  const bookings = new Map(matches.map(item => [`${item.orderId}:${item.trackingCode}`, item]));
  if (bookings.size !== 1) return null;
  const [booking] = bookings.values();
  return { tipaxOrderId: String(booking.orderId), trackingCode: String(booking.trackingCode) };
}
