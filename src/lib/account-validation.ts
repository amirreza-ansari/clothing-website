export type AccountFormState = { error?: string; success?: string };

/** Only known customer destinations can be used after authentication. */
export function customerReturnPath(value: unknown): string {
  if (typeof value !== "string" || value !== value.trim()) return "/";
  return /^\/(?:account(?:\/(?:profile|addresses|orders(?:\/[a-f0-9]{24})?))?|favorites|cart|checkout\/(?:shipping|payment))$/i.test(value)
    ? value : "/";
}

export function parseProfile(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (name.length < 2 || name.length > 50) return { error: "نام و نام خانوادگی باید بین ۲ تا ۵۰ کاراکتر باشد." };
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { error: "نشانی ایمیل معتبر نیست." };
  return { profile: { name, email: email || null } };
}

export function parsePasswordChange(formData: FormData) {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("newPassword") ?? "");
  const confirmation = String(formData.get("confirmPassword") ?? "");
  if (!currentPassword || currentPassword.length > 128) return { error: "رمز عبور فعلی را وارد کنید." };
  if (password.length < 8 || password.length > 128) return { error: "رمز عبور جدید باید بین ۸ تا ۱۲۸ کاراکتر باشد." };
  if (password !== confirmation) return { error: "تکرار رمز عبور با رمز جدید یکسان نیست." };
  if (password === currentPassword) return { error: "رمز عبور جدید باید با رمز فعلی متفاوت باشد." };
  return { credentials: { currentPassword, password } };
}

export const customerOrderFilters = {
  all: "همه سفارش‌ها", active: "جاری", delivered: "تحویل‌شده", unpaid: "پرداخت‌نشده", canceled: "لغوشده",
} as const;
export type CustomerOrderFilter = keyof typeof customerOrderFilters;

export function parseCustomerOrdersQuery(query: Record<string, string | string[] | undefined>) {
  const status: CustomerOrderFilter = typeof query.status === "string" && Object.hasOwn(customerOrderFilters, query.status)
    ? query.status as CustomerOrderFilter : "all";
  const number = typeof query.page === "string" && /^\d{1,6}$/.test(query.page) ? Number(query.page) : 1;
  return { status, page: Math.max(1, number) };
}
