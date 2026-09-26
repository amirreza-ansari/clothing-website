const COLOR_NAMES: Record<string, [string, string]> = {
  black: ["مشکی", "#111827"], white: ["سفید", "#ffffff"], silver: ["نقره‌ای", "#c0c0c0"],
  gray: ["خاکستری", "#808080"], grey: ["خاکستری", "#808080"], blue: ["آبی", "#0066ff"],
  red: ["قرمز", "#ef4444"], green: ["سبز", "#22c55e"], gold: ["طلایی", "#f59e0b"],
  purple: ["بنفش", "#8b5cf6"], pink: ["صورتی", "#ec4899"], orange: ["نارنجی", "#ff6b00"],
  yellow: ["زرد", "#ffff00"], brown: ["قهوه‌ای", "#a52a2a"], cyan: ["فیروزه‌ای", "#22d3ee"],
};
const HEX_NAMES: Record<string, string> = {
  "#000000": "مشکی", "#111827": "مشکی", "#ffffff": "سفید", "#9e9e9e": "خاکستری",
  "#6b7280": "خاکستری", "#64748b": "خاکستری", "#c0c0c0": "نقره‌ای", "#cbd5e1": "نقره‌ای", "#d1d5db": "نقره‌ای",
  ...Object.fromEntries(Object.values(COLOR_NAMES).map(([label, hex]) => [hex, label])),
};
export function colorOption(raw: string) {
  const value = raw.trim().toLowerCase();
  const named = COLOR_NAMES[value] ?? Object.values(COLOR_NAMES).find(([label]) => label === value);
  const hex = /^#[\da-f]{3}$/i.test(value) ? `#${value.slice(1).split("").map((c) => c + c).join("")}` : value;
  const swatch = named?.[1] ?? (/^#[\da-f]{6}$/i.test(hex) ? hex : "#94a3b8");
  const rgb = [1, 3, 5].map((start) => parseInt(swatch.slice(start, start + 2), 16));
  return { value, label: named?.[0] ?? HEX_NAMES[hex] ?? (value.startsWith("#") ? `رنگ ${value}` : raw.trim()),
    swatch, isLight: rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 165 };
}
