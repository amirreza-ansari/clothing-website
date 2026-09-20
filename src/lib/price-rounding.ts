/** Round a Toman price to the nearest 10^zeros; ties round up. */
export function roundProductPrice(price: number, zeros = 0): number {
  if (zeros === 0) return price;
  const increment = 10 ** zeros;
  return Math.round(price / increment) * increment;
}

/** Apply the product discount, then round the payable unit price once. */
export function calculateFinalPrice(price: number, discountPercent = 0, roundingZeros = 0): number {
  const discounted = price * (1 - discountPercent / 100);
  return roundingZeros === 0 ? Math.round(discounted) : roundProductPrice(discounted, roundingZeros);
}

/** Convert FX and markup, then round once to avoid double-rounding at boundaries. */
export function calculateDynamicPrice(
  foreignPrice: number,
  fxRate: number,
  markupPercent: number,
  roundingZeros = 0,
): number {
  const price = Math.max(0, foreignPrice * fxRate * (1 + markupPercent / 100));
  return roundingZeros === 0 ? Math.round(price) : roundProductPrice(price, roundingZeros);
}
