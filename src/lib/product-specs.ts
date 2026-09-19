import type { ProductSpecs } from "@/types/product";
import { formatNumber } from "@/lib/format";

export function getSpecAttributes(specs: unknown): { label: string; value: string }[] {
  if (!specs || typeof specs !== "object") return [];
  const attributes = (specs as Record<string, unknown>).attributes;
  if (!Array.isArray(attributes)) return [];
  return attributes.filter((item): item is { label: string; value: string } =>
    !!item && typeof item === "object" && typeof item.label === "string"
    && !!item.label.trim() && typeof item.value === "string" && !!item.value.trim(),
  ).map(({ label, value }) => ({ label, value }));
}

export function getProductSpecItems(specs: unknown): { label: string; value: string }[] {
  const attributes = getSpecAttributes(specs);
  if (!specs || typeof specs !== "object") return [];
  const s = specs as ProductSpecs;
  return [
    { label: "پردازنده (CPU)", value: s.cpu || "" },
    { label: "کارت گرافیک", value: s.gpu || "" },
    { label: "صفحه نمایش", value: s.screenSize > 0 ? `${formatNumber(s.screenSize)} اینچ` : "" },
    { label: "حافظه رم", value: s.ram > 0 ? `${formatNumber(s.ram)} گیگابایت` : "" },
    { label: "حافظه داخلی", value: s.storage || "" },
  ].filter((item) => item.value && !attributes.some((attribute) => attribute.label === item.label)).concat(attributes);
}

export function getProductSpecBadges(specs: ProductSpecs): string[] {
  const attributes = getSpecAttributes(specs);
  if (attributes.length) return attributes.slice(0, 4).map(({ label, value }) => `${label}: ${value}`);
  return [specs.cpu, specs.ram > 0 ? `${formatNumber(specs.ram)}GB RAM` : "", specs.storage, specs.gpu].filter(Boolean);
}
