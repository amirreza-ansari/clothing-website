import type { UserAddress } from "@/types/user";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const IRANIAN_MOBILE_REGEX = /^09\d{9}$/;
export const POSTAL_CODE_REGEX = /^\d{10}$/;

export type AddressDraft = Omit<UserAddress, "_id">;

export function normalizeIranianDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
}

export function normalizeMobileNumber(value: string): string {
  let normalized = normalizeIranianDigits(value).replace(/\D/g, "");

  if (normalized.startsWith("0098")) {
    normalized = `0${normalized.slice(4)}`;
  } else if (normalized.startsWith("+98")) {
    normalized = `0${normalized.slice(3)}`;
  } else if (normalized.startsWith("98")) {
    normalized = `0${normalized.slice(2)}`;
  }

  if (/^9\d{9}$/.test(normalized)) {
    normalized = `0${normalized}`;
  }

  return normalized;
}

export function normalizePostalCode(value: string): string {
  return normalizeIranianDigits(value).replace(/\D/g, "");
}

export function formatPostalCode(value: string): string {
  return normalizeIranianDigits(value).replace(/\d/g, (digit) =>
    PERSIAN_DIGITS[Number(digit)] ?? digit,
  );
}

export function isValidAddress(address: UserAddress | null): address is UserAddress {
  if (!address) return false;

  return (
    address.receiverName.trim().length >= 2 &&
    IRANIAN_MOBILE_REGEX.test(normalizeMobileNumber(address.receiverPhone)) &&
    address.city.trim().length > 0 &&
    POSTAL_CODE_REGEX.test(normalizePostalCode(address.postalCode)) &&
    address.address.trim().length >= 10
  );
}
