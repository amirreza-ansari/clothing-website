import "server-only";

import { createHash, randomInt } from "node:crypto";
import { connectDB } from "@/lib/db";
import { authSecret, safeEqual } from "@/lib/session-token";
import { kavenegarTemplate, sendTemplateSms } from "@/lib/kavenegar";
import { MAX_OTP_ATTEMPTS, OTP_RESEND_MS, OTP_TTL_MS, type OtpChallenge } from "@/lib/otp-policy";
import { UserModel } from "@/models/User";

export type OtpFailure = { error: string; codeExpired?: boolean };
export type OtpRequestResult = OtpFailure | { challenge: OtpChallenge };

function hashOtp(mobileNumber: string, code: string) {
  return createHash("sha256").update(`${authSecret()}:${mobileNumber}:${code}`).digest("hex");
}

/** Reserve the send atomically, so double clicks and separate tabs cannot replace a fresh code. */
export async function issueOtp(mobileNumber: string): Promise<OtpRequestResult> {
  const template = kavenegarTemplate("otp");
  const code = String(randomInt(100000, 1_000_000));
  const otpCode = hashOtp(mobileNumber, code);
  await connectDB();
  try {
    await UserModel.updateOne({ mobileNumber }, {
      $setOnInsert: { name: "کاربر جدید", role: "user", profileCompletedAt: null },
    }, { upsert: true, setDefaultsOnInsert: true });
  } catch (error) {
    // Concurrent first-time requests may both try to create the same mobile number.
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
  }
  const now = Date.now();
  const expiresAt = new Date(now + OTP_TTL_MS);
  const resendAt = new Date(now + OTP_RESEND_MS);
  const reserved = await UserModel.findOneAndUpdate({
    mobileNumber, isBlocked: { $ne: true },
    $or: [{ otpResendAt: null }, { otpResendAt: { $lte: new Date(now) } }],
  }, { $set: { otpCode, otpExpiresAt: expiresAt, otpResendAt: resendAt, otpAttempts: 0 } }, {
    returnDocument: "after",
  }).select("_id").lean();
  if (!reserved) {
    const current = await UserModel.findOne({ mobileNumber }).select("isBlocked +otpCode +otpExpiresAt +otpResendAt").lean();
    if (current?.isBlocked) return { error: "ورود به این حساب امکان‌پذیر نیست." };
    // Resume a challenge after a reload without sending or replacing the existing SMS.
    if (current?.otpCode && current.otpExpiresAt && current.otpResendAt) {
      return { challenge: { mobileNumber, expiresAt: current.otpExpiresAt.getTime(), resendAt: current.otpResendAt.getTime(), serverNow: Date.now() } };
    }
    return { error: "برای دریافت کد جدید، یک دقیقه صبر کنید." };
  }
  try {
    await sendTemplateSms({ receptor: mobileNumber, template, token: code });
  } catch (error) {
    // Never leave an undelivered code usable or clear a code from a later request.
    await UserModel.updateOne({ _id: reserved._id, otpCode, otpExpiresAt: expiresAt }, {
      $set: { otpCode: null, otpExpiresAt: null, otpResendAt: null, otpAttempts: 0 },
    });
    throw error;
  }
  return { challenge: { mobileNumber, expiresAt: expiresAt.getTime(), resendAt: resendAt.getTime(), serverNow: Date.now() } };
}

/** All expiry, attempt and single-use checks are enforced against stored state. */
export async function consumeOtp(mobileNumber: string, code: string) {
  await connectDB();
  const user = await UserModel.findOne({ mobileNumber, isBlocked: { $ne: true } })
    .select("+otpCode +otpExpiresAt +otpAttempts").lean();
  if (!user?.otpCode || !user.otpExpiresAt || user.otpExpiresAt.getTime() <= Date.now()) {
    return { error: "اعتبار کد ورود تمام شده است. کد جدید دریافت کنید.", codeExpired: true } satisfies OtpFailure;
  }
  if ((user.otpAttempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    return { error: "تعداد تلاش‌های مجاز تمام شده است. کد جدید دریافت کنید.", codeExpired: true } satisfies OtpFailure;
  }
  const active = {
    _id: user._id, isBlocked: { $ne: true }, otpCode: user.otpCode,
    otpExpiresAt: { $eq: user.otpExpiresAt, $gt: new Date() },
    otpAttempts: { $lt: MAX_OTP_ATTEMPTS },
  };
  if (!safeEqual(user.otpCode, hashOtp(mobileNumber, code))) {
    const attempted = await UserModel.findOneAndUpdate(active, { $inc: { otpAttempts: 1 } }, { returnDocument: "after" })
      .select("+otpAttempts").lean();
    if (!attempted || attempted.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return { error: "کد قابل استفاده نیست. کد جدید دریافت کنید.", codeExpired: true } satisfies OtpFailure;
    }
    return { error: "کد واردشده درست نیست. دوباره بررسی کنید.", codeExpired: false } satisfies OtpFailure;
  }
  const consumed = await UserModel.findOneAndUpdate(active, {
    $set: { otpCode: null, otpExpiresAt: null, otpAttempts: 0 },
  }, { returnDocument: "after" }).select("name profileCompletedAt").lean();
  if (!consumed) return { error: "کد قابل استفاده نیست. کد جدید دریافت کنید.", codeExpired: true } satisfies OtpFailure;
  return { user: consumed };
}
