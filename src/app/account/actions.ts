"use server";

import { revalidatePath } from "next/cache";
import { requireAccountUser } from "@/lib/account";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { AUTH_LIMIT_MESSAGE, consumeAuthBucket } from "@/lib/auth-limit";
import { parseProfile, parsePasswordChange, type AccountFormState } from "@/lib/account-validation";
import { UserModel } from "@/models/User";

export async function updateProfile(_state: AccountFormState, data: FormData): Promise<AccountFormState> {
  const user = await requireAccountUser("/account/profile");
  const parsed = parseProfile(data);
  if (!parsed.profile) return { error: parsed.error };
  try {
    const result = await UserModel.updateOne({ _id: user._id, isBlocked: { $ne: true } }, { $set: { ...parsed.profile, profileCompletedAt: new Date() } }, { runValidators: true });
    if (!result.matchedCount) return { error: "حساب کاربری در دسترس نیست." };
  } catch {
    return { error: "ذخیره اطلاعات انجام نشد. لطفاً دوباره تلاش کنید." };
  }
  revalidatePath("/", "layout");
  return { success: "اطلاعات حساب شما ذخیره شد." };
}

export async function changePassword(_state: AccountFormState, data: FormData): Promise<AccountFormState> {
  const user = await requireAccountUser("/account/profile");
  const parsed = parsePasswordChange(data);
  if (!parsed.credentials) return { error: parsed.error };
  try {
    if (!(await consumeAuthBucket(`password-change:${user._id}`, 5))) return { error: AUTH_LIMIT_MESSAGE };
    const stored = await UserModel.findById(user._id).select("+passwordHash").lean();
    if (!stored?.passwordHash || !(await verifyPassword(parsed.credentials.currentPassword, stored.passwordHash))) {
      return { error: "رمز عبور فعلی نادرست است." };
    }
    const passwordHash = await hashPassword(parsed.credentials.password);
    const result = await UserModel.updateOne({ _id: user._id, passwordHash: stored.passwordHash, isBlocked: { $ne: true } }, { $set: { passwordHash } });
    if (!result.modifiedCount) return { error: "تغییر رمز انجام نشد. لطفاً دوباره تلاش کنید." };
    return { success: "رمز عبور شما با موفقیت تغییر کرد." };
  } catch {
    return { error: "تغییر رمز انجام نشد. لطفاً دوباره تلاش کنید." };
  }
}
