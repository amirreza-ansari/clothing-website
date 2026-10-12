// Run on the affected application server to test its actual outbound IP.
// No database access, customer data, payment completion, or inventory changes.
const args = process.argv.slice(2);
const originArg = args.find((arg) => arg.startsWith("--callback-origin="));
const amountArg = args.find((arg) => arg.startsWith("--amount-toman="));
if (args.some((arg) => arg !== "--request" && arg !== originArg && arg !== amountArg)) {
  throw new Error("Use --request, --amount-toman=10000 and/or --callback-origin=https://your-store-domain.");
}
const amountToman = amountArg ? Number(amountArg.slice("--amount-toman=".length)) : 10000;
if (!Number.isSafeInteger(amountToman) || amountToman <= 0 || !Number.isSafeInteger(amountToman * 10)) {
  throw new Error("--amount-toman must be a positive safe integer with an exact Rial conversion.");
}
const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();
const sandbox = process.env.ZARINPAL_SANDBOX !== "false";
const endpoint = `https://${sandbox ? "sandbox" : "payment"}.zarinpal.com/pg/v4/payment/request.json`;
let callbackUrl;
try {
  const url = new URL(originArg?.slice("--callback-origin=".length) || process.env.APP_BASE_URL || "");
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
    !["http:", "https:"].includes(url.protocol) || (!sandbox && url.protocol !== "https:")) throw new Error();
  callbackUrl = `${url.origin}/api/payment/callback`;
} catch {
  console.error("APP_BASE_URL (or --callback-origin) must be a valid origin; live payments require HTTPS.");
  process.exit(1);
}
if (!merchantId) {
  console.error("ZARINPAL_MERCHANT_ID is missing.");
  process.exit(1);
}
const payload = {
  merchant_id: merchantId,
  amount: amountToman * 10,
  callback_url: callbackUrl,
  description: "بررسی فنی اتصال درگاه لپ ایران",
};
console.log(JSON.stringify({
  timestamp: new Date().toISOString(),
  mode: sandbox ? "sandbox" : "live",
  endpoint,
  request: { ...payload, merchant_id: "[redacted]" },
}, null, 2));
if (!args.includes("--request")) {
  console.log("Configuration only. Add --request to create one unpaid diagnostic request (no charge or order).");
  process.exit(0);
}
let httpStatus = null;
try {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  httpStatus = response.status;
  const body = await response.json();
  const code = body?.errors?.code ?? body?.data?.code ?? null;
  const message = body?.errors?.message ?? body?.data?.message;
  const accepted = response.ok && code === 100 && typeof body?.data?.authority === "string" && Boolean(body.data.authority.trim());
  console.log(JSON.stringify({
    httpStatus, code,
    message: typeof message === "string" ? message.replaceAll(merchantId, "[redacted]") : null,
    authorityIssued: accepted,
  }, null, 2));
  process.exitCode = accepted ? 0 : 1;
} catch (error) {
  const code = error?.cause?.code;
  console.error(JSON.stringify({
    httpStatus,
    error: error?.name === "TimeoutError" ? "Gateway request timed out" : "Network failure or invalid gateway response",
    transportCode: typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code) ? code : null,
  }, null, 2));
  process.exitCode = 1;
}
