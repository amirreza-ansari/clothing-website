const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian and Arabic-Indic numerals to the ASCII digits used by APIs. */
export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
}

export function normalizeMobileNumber(value: string): string {
  let normalized = normalizeDigits(value).replace(/\D/g, "");
  if (normalized.startsWith("0098")) normalized = `0${normalized.slice(4)}`;
  else if (normalized.startsWith("98")) normalized = `0${normalized.slice(2)}`;
  if (/^9\d{9}$/.test(normalized)) normalized = `0${normalized}`;
  return normalized;
}

/** Normalize an OTP while accepting both Persian and Arabic-Indic keypad input. */
export function normalizeOtpCode(value: string): string {
  return normalizeDigits(value).replace(/[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
}
