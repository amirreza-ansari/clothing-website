"use server";

import { allowAuthAttempt, AUTH_LIMIT_MESSAGE } from "@/lib/auth-limit";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import {
  createUserSession,
  destroyUserSession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { IRANIAN_MOBILE_REGEX, UserModel } from "@/models/User";
import { customerReturnPath } from "@/lib/account-validation";

export type AuthFormState = {
  error?: string;
};

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeMobileNumber(value: string): string {
  let normalized = value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/\D/g, "");

  if (normalized.startsWith("0098")) {
    normalized = `0${normalized.slice(4)}`;
  } else if (normalized.startsWith("+98")) {
    normalized = `0${normalized.slice(3)}`;
  } else if (normalized.startsWith("98")) {
    normalized = `0${normalized.slice(2)}`;
  }

  if (/^9\d{9}$/.test(normalized)) {
    normalized = `0${normalized}`;
  }

  return normalized;
}

function isDuplicateKeyError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000,
  );
}

export async function signupUser(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const mobileNumber = normalizeMobileNumber(
    String(formData.get("mobileNumber") ?? ""),
  );
  const password = String(formData.get("password") ?? "");

  if (name.length < 2 || name.length > 50) {
    return { error: "نام کاربری باید بین ۲ تا ۵۰ کاراکتر باشد." };
  }

  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber)) {
    return { error: "شماره موبایل معتبر نیست. مثال: ۰۹۱۲۳۴۵۶۷۸۹" };
  }

  if (password.length < 8 || password.length > 128) {
    return { error: "رمز عبور باید بین ۸ تا ۱۲۸ کاراکتر باشد." };
  }

  try {
    if (!(await allowAuthAttempt("signup", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE };
    await connectDB();

    const existingUser = await UserModel.exists({ mobileNumber });

    if (existingUser) {
      return { error: "ثبت‌نام انجام نشد. اطلاعات را بررسی کنید یا وارد حساب خود شوید." };
    }

    const passwordHash = await hashPassword(password);
    const user = await UserModel.create({ name, mobileNumber, passwordHash });

    await createUserSession(String(user._id));
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return { error: "ثبت‌نام انجام نشد. اطلاعات را بررسی کنید یا وارد حساب خود شوید." };
    }

    console.error("User signup failed");
    return { error: "ثبت‌نام انجام نشد. لطفاً دوباره تلاش کنید." };
  }

  redirect(customerReturnPath(formData.get("next")));
}

export async function loginUser(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const mobileNumber = normalizeMobileNumber(
    String(formData.get("mobileNumber") ?? ""),
  );
  const password = String(formData.get("password") ?? "");

  if (!IRANIAN_MOBILE_REGEX.test(mobileNumber) || !password || password.length > 128) {
    return { error: "شماره موبایل یا رمز عبور نادرست است." };
  }

  try {
    if (!(await allowAuthAttempt("login", mobileNumber))) return { error: AUTH_LIMIT_MESSAGE };
    await connectDB();

    const user = await UserModel.findOne({ mobileNumber })
      .select("+passwordHash")
      .lean();

    if (
      user?.isBlocked ||
      !user?.passwordHash ||
      !(await verifyPassword(password, user.passwordHash))
    ) {
      return { error: "شماره موبایل یا رمز عبور نادرست است." };
    }

    await createUserSession(String(user._id));
  } catch {
    console.error("User login failed");
    return { error: "ورود انجام نشد. لطفاً دوباره تلاش کنید." };
  }

  redirect(customerReturnPath(formData.get("next")));
}

export async function logoutUser(): Promise<void> {
  await destroyUserSession();
  redirect("/");
}
