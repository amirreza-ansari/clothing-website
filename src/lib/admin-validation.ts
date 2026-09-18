export class AdminInputError extends Error {}
export function textField(
  value: unknown,
  label: string,
  max = 200,
  required = true,
): string {
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  )
    throw new AdminInputError(`${label} معتبر نیست.`);
  return value.trim();
}
export function safeLink(value: unknown, image = false): string {
  const text = textField(value, image ? "نشانی تصویر" : "پیوند", 2000, false);
  if (!text) return "";
  if (/^\/(?!\/)/.test(text) && !/[\\\s\x00-\x1f]/.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {}
  throw new AdminInputError(
    "از مسیر داخلی یا نشانی امن با https استفاده کنید.",
  );
}
export function slugField(value: unknown): string {
  const slug = textField(value, "نامک", 120).toLowerCase();
  if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug))
    throw new AdminInputError("نامک باید شامل حروف، عدد و خط تیره باشد.");
  return slug;
}
export function numberField(
  value: unknown,
  label: string,
  min: number,
  max: number,
): number {
  if (typeof value !== "string" && typeof value !== "number")
    throw new AdminInputError(`${label} معتبر نیست.`);
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AdminInputError(
      `${label} باید بین ${min.toLocaleString("fa-IR")} و ${max.toLocaleString("fa-IR")} باشد.`,
    );
  return n;
}
export function validateCategoryTree(
  nodes: { id: string; parentId: string | null }[],
  id: string,
  parentId: string | null,
) {
  const parents = new Map(nodes.map((n) => [n.id, n.parentId]));
  if (parentId && !parents.has(parentId))
    throw new AdminInputError("دسته‌بندی والد یافت نشد.");
  parents.set(id, parentId);
  for (const key of parents.keys()) {
    const seen = new Set<string>();
    let current: string | null = key;
    while (current) {
      if (seen.has(current))
        throw new AdminInputError(
          "یک دسته‌بندی نمی‌تواند زیرمجموعه خودش باشد.",
        );
      seen.add(current);
      if (seen.size > 3)
        throw new AdminInputError("حداکثر سه سطح دسته‌بندی مجاز است.");
      current = parents.get(current) ?? null;
    }
  }
}
export function canAdvanceOrder(current: string, next: string, paid: boolean) {
  return (
    paid &&
    ((current === next &&
      ["processing", "shipped", "delivered"].includes(current)) ||
      (current === "processing" && next === "shipped") ||
      (current === "shipped" && next === "delivered"))
  );
}
