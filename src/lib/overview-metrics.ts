import type { OrderStatus, PaymentStatus } from "@/types/order";

export const dayMs = 86_400_000;
export const stockLimit = 3;
export const orderPageSize = 5;
export const timeZone = "Asia/Tehran";
const keyParts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
export const dayKey = (value: Date) => keyParts.format(value);
export const shiftDay = (day: string, offset: number) => new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10);
export const faDate = (day: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Intl.DateTimeFormat("fa-IR", { ...options, timeZone }).format(new Date(day.length === 10 ? day + "T12:00:00Z" : day));

const persian = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
export function fromPersianDate(input: string) {
  const ascii = input.trim().replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  if (!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(ascii)) return null;
  const [year, month, day] = ascii.split("/").map(Number);
  if (year < 1300 || year > 1500 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const estimate = Date.UTC(year + 621, 2, 20 + Math.min(month - 1, 6) * 31 + Math.max(month - 7, 0) * 30 + day - 1);
  for (let delta = -2; delta <= 2; delta++) {
    const date = new Date(estimate + delta * dayMs);
    const parts = Object.fromEntries(persian.formatToParts(date).map(part => [part.type, Number(part.value)]));
    if (parts.year === year && parts.month === month && parts.day === day) return date.toISOString().slice(0, 10);
  }
  return null;
}
export const ranges = { "1": "امروز", "7": "۷ روز گذشته", "30": "۳۰ روز گذشته", "90": "۳ ماه گذشته", "365": "یک سال گذشته", custom: "بازه دلخواه" };
export type RangeKey = keyof typeof ranges;
export type Range = { start: string; end: string };
export function validRange(start: string, end: string, today: string) {
  const iso = (value: string) => /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && shiftDay(value, 0) === value;
  return iso(start) && iso(end) && start <= end && end <= today && Date.parse(end) - Date.parse(start) < 366 * dayMs;
}
export function change(current: number, previous: number) {
  return previous > 0 ? Math.round((current - previous) / previous * 1000) / 10 : null;
}
export const statusInfo = {
  paid: ["پرداخت‌شده", "#10B981"], pending: ["در انتظار پرداخت", "#F59E0B"], failed: ["پرداخت ناموفق", "#F04452"],
  processing: ["در حال پردازش", "#0866F5"], shipped: ["ارسال‌شده", "#8463CC"], delivered: ["تحویل‌شده", "#10B981"], canceled: ["لغوشده", "#F04452"],
} as const;
export type Status = keyof typeof statusInfo;
export type StatusCounts = Record<Status, number>;
export type SalesPoint = { day: string; previousDay: string; sales: number; previous: number; paid: number };
export type Ranking = { id: string; name: string; quantity: number; total: number; image?: string };
export type Rankings = { quantity: Ranking[]; total: Ranking[] };
export type OrderRow = { id: string; customer: string; product: string; extra: number; total: number; createdAt: string; payment: PaymentStatus; status: OrderStatus };
export type OrderQuery = { q: string; status: string; sort: string; page: number };
export const initialQuery: OrderQuery = { q: "", status: "", sort: "latest", page: 1 };
export type OrderPage = { rows: OrderRow[]; total: number; page: number };

