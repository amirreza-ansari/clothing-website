import "server-only";
import { AppError } from "./errors";
import { isCheckoutEnabled, hasPaymentMerchant } from "./production-config";
export { isCheckoutEnabled } from "./production-config";
export const CHECKOUT_UNAVAILABLE = "ثبت سفارش در حال حاضر فعال نیست. لطفاً بعداً دوباره مراجعه کنید.";
export function assertCheckoutEnabled() {
  if (!isCheckoutEnabled()) throw new AppError(CHECKOUT_UNAVAILABLE, 503);
}

export const PAYMENT_UNAVAILABLE = "پرداخت آنلاین هنوز فعال نشده است. لطفاً برای ثبت سفارش با فروشگاه تماس بگیرید.";
/** Run before any user/order/inventory writes. Reading checkout remains available. */
export function assertPaymentConfigured() {
  assertCheckoutEnabled();
  if (!hasPaymentMerchant()) throw new AppError(PAYMENT_UNAVAILABLE, 503);
}
