"use server";

import { safeEqual } from "@/lib/session-token";
import { allowAuthAttempt, AUTH_LIMIT_MESSAGE } from "@/lib/auth-limit";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE, createAdminToken } from "@/lib/admin-auth";

export type AdminLoginState = {
  error?: string;
};

export async function adminLogin(
  _previousState: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const password = String(formData.get("password") ?? "");
  const expectedPassword = process.env.ADMIN_PASSWORD;

  if (!password || password.length > 128) return { error: "رمز عبور مدیر نادرست است." };
  try {
    if (!(await allowAuthAttempt("admin"))) return { error: AUTH_LIMIT_MESSAGE };
  } catch { return { error: "ورود انجام نشد. لطفاً دوباره تلاش کنید." }; }
  if (!expectedPassword || !safeEqual(password, expectedPassword)) {
    return { error: "رمز عبور مدیر نادرست است." };
  }

  const token = createAdminToken();
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ADMIN_SESSION_MAX_AGE,
    path: "/",
  });

  redirect("/admin/overview");
}

export async function adminLogout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  redirect("/admin/login");
}
