export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 5 * 60_000;
export const OTP_RESEND_MS = 60_000;
export const MAX_OTP_ATTEMPTS = 5;

export type OtpChallenge = {
  mobileNumber: string;
  expiresAt: number;
  resendAt: number;
  serverNow: number;
};
