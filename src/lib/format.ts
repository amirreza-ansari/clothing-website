export function formatToman(amount: number): string {
  const formatted = new Intl.NumberFormat('fa-IR').format(amount);
  return `${formatted} تومان`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('fa-IR').format(num);
}

export function formatPrice(price: number, discountPercent: number = 0): {
  original: string;
  final: string;
  discount: string;
} {
  const finalPrice = Math.round(price * (1 - discountPercent / 100));
  return {
    original: formatToman(price),
    final: formatToman(finalPrice),
    discount: formatNumber(discountPercent),
  };
}
