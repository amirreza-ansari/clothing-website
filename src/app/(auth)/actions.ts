"use server";

import { createHash, randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { createUserSession, destroyUserSession } from "@/lib/auth";
import { allowAuthAttempt, AUTH_LIMIT_MESSAGE } from "@/lib/auth-limit";
import { authSecret, safeEqual } from "@/lib/session-token";
import { IRANIAN_MOBILE_REGEX, UserModel } from "@/models/User";
import { customerReturnPath } from "@/lib/account-validation";
import { kavenegarTemplate, sendTemplateSms } from "@/lib/kavenegar";
import { normalizeMobileNumber } from "@/lib/mobile";

export type AuthFormState = {
  error?: string;
  step?: "mobile" | "code";
  mobileNumber?: string;
};

const OTP_TTL_MS = 5 * 60_000;
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(mobileNumber: string, code: string) {
  return createHash("sha256").update(`${authSecret()}:${mobileNumber}:${code}`).digest("hex");
}

export async function requestOtp(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mobileNumber = normalizeMobileNumber(String(formData.get("mobileNumber") ?? ""));
  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber)) return { error: "شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹", step: "mobile" };
  if (!(await allowAuthAttempt("otp-request", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE, step: "mobile" };

  const code = String(randomInt(100000, 1_000_000));
  const otpCode = hashOtp(mobileNumber, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  try {
    await connectDB();
    const user = await UserModel.findOneAndUpdate(
      { mobileNumber },
      { $set: { otpCode, otpExpiresAt: expiresAt, otpAttempts: 0 }, $setOnInsert: { name: "کاربر جدید", role: "user", profileCompletedAt: null } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).select("isBlocked mobileNumber").lean();
    if (user?.isBlocked) {
      await UserModel.updateOne({ mobileNumber }, { $set: { otpCode: null, otpExpiresAt: null, otpAttempts: 0 } });
      return { error: "ورود به این حساب امکان‌پذیر نیست.", step: "mobile" };
    }
    await sendTemplateSms({ receptor: mobileNumber, template: kavenegarTemplate("otp"), token: code });
    return { step: "code", mobileNumber };
  } catch (error) {
    await UserModel.updateOne({ mobileNumber, otpCode }, { $set: { otpCode: null, otpExpiresAt: null, otpAttempts: 0 } }).catch(() => undefined);
    console.error("OTP request failed", error instanceof Error ? error.name : "UnknownError");
    return { error: "ارسال کد ورود انجام نشد. لطفاً دوباره تلاش کنید.", step: "mobile" };
  }
}

export async function verifyOtp(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const mobileNumber = normalizeMobileNumber(String(formData.get("mobileNumber") ?? ""));
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  const next = customerReturnPath(formData.get("next"));
  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber) || !/^\d{6}$/.test(code)) return { error: "کد ورود یا شماره موبایل نادرست است.", step: "code", mobileNumber };
  if (!(await allowAuthAttempt("otp-verify", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE, step: "code", mobileNumber };
  try {
    await connectDB();
    const user = await UserModel.findOne({ mobileNumber, isBlocked: { $ne: true } }).select("+otpCode +otpExpiresAt +otpAttempts name profileCompletedAt").lean();
    const expected = user?.otpCode;
    if (!user || !expected || !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now() || (user.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS || !safeEqual(expected, hashOtp(mobileNumber, code))) {
      if (user && (user.otpAttempts ?? 0) < MAX_OTP_ATTEMPTS) await UserModel.updateOne({ _id: user._id }, { $inc: { otpAttempts: 1 } });
      return { error: "کد ورود نادرست یا منقضی شده است.", step: "code", mobileNumber };
    }
    const consumed = await UserModel.findOneAndUpdate(
      { _id: user._id, otpCode: expected, otpExpiresAt: { $gt: new Date() } },
      { $set: { otpCode: null, otpExpiresAt: null, otpAttempts: 0 } },
      { returnDocument: "after" },
    ).select("name profileCompletedAt").lean();
    if (!consumed) return { error: "کد ورود قبلاً استفاده شده است.", step: "code", mobileNumber };
    await createUserSession(String(consumed._id));
    redirect(consumed.profileCompletedAt || consumed.name !== "کاربر جدید" ? next : `/account/profile?setup=1&next=${encodeURIComponent(next)}`);
  } catch (error) {
    console.error("OTP verification failed", error instanceof Error ? error.name : "UnknownError");
    return { error: "ورود انجام نشد. لطفاً دوباره تلاش کنید.", step: "code", mobileNumber };
  }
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
