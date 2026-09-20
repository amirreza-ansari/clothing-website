import { calculateFinalPrice } from "@/lib/price-rounding";

const persianNumber = new Intl.NumberFormat("fa-IR");

export function formatToman(amount: number): string {
  const formatted = formatNumber(amount);
  return `${formatted} تومان`;
}

export function formatNumber(num: number): string {
  if (!Number.isFinite(num)) throw new RangeError("Expected a finite number.");
  return persianNumber.format(num);
}

export function formatPrice(price: number, discountPercent = 0, roundingZeros = 0): {
  original: string;
  final: string;
  discount: string;
} {
  const finalPrice = calculateFinalPrice(price, discountPercent, roundingZeros);
  return {
    original: formatToman(price),
    final: formatToman(finalPrice),
    discount: formatNumber(discountPercent),
  };
}
