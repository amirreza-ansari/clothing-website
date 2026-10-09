"use server";

import { redirect } from "next/navigation";
import { createUserSession, destroyUserSession } from "@/lib/auth";
import { allowAuthAttempt, AUTH_LIMIT_MESSAGE } from "@/lib/auth-limit";
import { IRANIAN_MOBILE_REGEX } from "@/models/User";
import { customerReturnPath } from "@/lib/account-validation";
import { normalizeMobileNumber, normalizeOtpCode } from "@/lib/mobile";
import { consumeOtp, issueOtp } from "@/lib/otp";
import type { OtpChallenge } from "@/lib/otp-policy";
import { KavenegarError } from "@/lib/kavenegar";

export type AuthFormState = {
  error?: string;
  step?: "mobile" | "code";
  challenge?: OtpChallenge;
  codeExpired?: boolean;
};

export async function requestOtp(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mobileNumber = normalizeMobileNumber(String(formData.get("mobileNumber") ?? ""));
  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber)) return { error: "شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹", step: "mobile" };
  try {
    if (!(await allowAuthAttempt("otp-request", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE };
    const result = await issueOtp(mobileNumber);
    if ("error" in result) return result;
    return { step: "code", challenge: result.challenge };
  } catch (error) {
    // Provider codes help diagnose configuration without logging the key, phone or OTP.
    console.error("OTP request failed", error instanceof KavenegarError ? error.message : "Service unavailable");
    return { error: "ارسال کد ورود انجام نشد. لطفاً دوباره تلاش کنید.", codeExpired: true };
  }
}

export async function verifyOtp(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mobileNumber = normalizeMobileNumber(String(formData.get("mobileNumber") ?? ""));
  const code = normalizeOtpCode(String(formData.get("code") ?? ""));
  const next = customerReturnPath(formData.get("next"));
  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber) || !/^\d{6}$/.test(code)) return { error: "کد ورود باید شش رقم باشد.", step: "code" };
  let destination = next;
  try {
    if (!(await allowAuthAttempt("otp-verify", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE };
    const result = await consumeOtp(mobileNumber, code);
    if ("error" in result) return result;
    const user = result.user;
    await createUserSession(String(user._id));
    destination = user.profileCompletedAt || user.name !== "کاربر جدید" ? next : `/account/profile?setup=1&next=${encodeURIComponent(next)}`;
  } catch {
    console.error("OTP verification failed: service unavailable");
    return { error: "ورود انجام نشد. لطفاً کد جدید دریافت کنید.", step: "code", codeExpired: true };
  }
  // redirect throws Next.js control flow; catching it reports failure after the
  // session cookie has already been set. Always redirect outside the try/catch.
  redirect(destination);
}

/** Kept as a compatibility export for stale client bundles during deployment. */
export async function loginUser(_state: AuthFormState, formData: FormData) {
  return requestOtp(_state, formData);
}

/** Registration is now implicit in verified phone login. */
export async function signupUser(): Promise<AuthFormState> {
  return { error: "ثبت‌نام جداگانه لازم نیست؛ با شماره موبایل خود وارد شوید." };
}

export async function logoutUser(): Promise<void> {
  await destroyUserSession();
  redirect("/");
}
