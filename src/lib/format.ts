const numberFormatter = new Intl.NumberFormat("fa-IR");

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) throw new RangeError("A finite number is required.");
  return numberFormatter.format(value);
}

/** Values are already in Tomans; this does not convert from Rials. */
export function formatToman(value: number): string {
  return `${formatNumber(value)} تومان`;
}
