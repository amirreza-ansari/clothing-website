/** Pure validation: errors contain variable names only, never values. */
type Environment = Record<string, string | undefined>;
const placeholder = /^(?:your-|choose-a-|my-bucket)|USERNAME:PASSWORD@|\.example(?:\/|$)/i;
export function isCheckoutEnabled(env: Environment = process.env): boolean {
  return env.CHECKOUT_ENABLED === undefined || env.CHECKOUT_ENABLED === "true";
}
export function hasPaymentMerchant(env: Environment = process.env): boolean {
  const merchant = env.ZARINPAL_MERCHANT_ID?.trim();
  return Boolean(merchant && !placeholder.test(merchant));
}
export function productionConfigErrors(env: Environment = process.env): string[] {
  const errors: string[] = [];
  const requireValue = (key: string, min = 1) => {
    const value = env[key]?.trim();
    if (!value || value.length < min || placeholder.test(value)) errors.push(`${key}: missing, placeholder, or too short`);
  };
  const https = (key: string, originOnly = false) => {
    try {
      const u = new URL(env[key] || "");
      if (u.protocol !== "https:" || u.username || u.password || u.search || u.hash ||
        ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname) ||
        (originOnly && u.pathname !== "/")) throw new Error();
    } catch { errors.push(`${key}: must be a public HTTPS ${originOnly ? "origin" : "URL"}`); }
  };
  for (const key of ["MONGODB_URI", "APP_BASE_URL", "LIARA_ENDPOINT", "LIARA_BUCKET_NAME", "LIARA_ACCESS_KEY", "LIARA_SECRET_KEY"]) requireValue(key);
  for (const key of ["AUTH_SECRET", "CRON_SECRET"]) requireValue(key, 32);
  requireValue("ADMIN_PASSWORD", 16);
  if ((env.ADMIN_PASSWORD?.length || 0) > 128) errors.push("ADMIN_PASSWORD: maximum 128 characters");
  if (!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI || "")) errors.push("MONGODB_URI: invalid scheme");
  if (!/^mongodb(?:\+srv)?:\/\/[^/]+\/[^?\/]+(?:\?|$)/.test(env.MONGODB_URI || "")) errors.push("MONGODB_URI: explicit database name required");
  https("APP_BASE_URL", true);
  https("LIARA_ENDPOINT");
  if (env.LIARA_PUBLIC_BASE_URL) https("LIARA_PUBLIC_BASE_URL");
  if (!["staging", "production"].includes(env.DEPLOYMENT_ENV || "")) errors.push("DEPLOYMENT_ENV: choose staging or production");
  for (const key of ["CHECKOUT_ENABLED", "CHAT_ENABLED", "BLOG_AI_ENABLED"]) {
    if (env[key] !== undefined && !["true", "false"].includes(env[key]!)) errors.push(`${key}: must be true or false`);
  }
  if (env.AUTH_TRUSTED_IP_HEADER && !["x-real-ip", "x-forwarded-for"].includes(env.AUTH_TRUSTED_IP_HEADER)) errors.push("AUTH_TRUSTED_IP_HEADER: unsupported header");
  // Missing merchant credentials affect payment initiation, not deployment or other features.
  if (isCheckoutEnabled(env) && hasPaymentMerchant(env)) {
    for (const key of ["ZARINPAL_MERCHANT_ID", "TIPAX_BASE_URL", "TIPAX_USERNAME", "TIPAX_PASSWORD", "TIPAX_API_KEY", "TIPAX_ORIGIN_ADDRESS_ID", "TIPAX_PACKAGE_PROFILE", "SUPPORT_PHONE"]) requireValue(key);
    https("TIPAX_BASE_URL");
    if (!["true", "false"].includes(env.ZARINPAL_SANDBOX || "") ||
      (env.DEPLOYMENT_ENV === "production" && env.ZARINPAL_SANDBOX !== "false")) errors.push("ZARINPAL_SANDBOX: choose an explicit gateway mode; production requires false");
    try {
      const host = new URL(env.TIPAX_BASE_URL || "").hostname;
      if ((env.ZARINPAL_SANDBOX === "true") !== (host === "omtestapi.tipax.ir")) errors.push("TIPAX_BASE_URL: does not match gateway test/live mode");
    } catch { /* URL error already recorded */ }
    const origin = Number(env.TIPAX_ORIGIN_ADDRESS_ID);
    if (!Number.isSafeInteger(origin) || origin < 1) errors.push("TIPAX_ORIGIN_ADDRESS_ID: positive integer required");
    try {
      const p = JSON.parse(env.TIPAX_PACKAGE_PROFILE || "{}");
      for (const key of ["weight", "length", "width", "height", "packingId", "packageContentId", "serviceId", "maxItems"]) {
        if (!Number.isFinite(p[key]) || p[key] <= 0) throw new Error();
      }
      for (const key of ["packingId", "packageContentId", "serviceId", "maxItems"]) if (!Number.isSafeInteger(p[key])) throw new Error();
      if (![1, 10].includes(p.valueMultiplier)) throw new Error();
    } catch { errors.push("TIPAX_PACKAGE_PROFILE: invalid parcel profile"); }
  }
  if (env.CHAT_ENABLED === "true" || env.BLOG_AI_ENABLED === "true") requireValue("GAPGPT_API_KEY");
  return errors;
}
