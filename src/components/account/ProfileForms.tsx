"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/account/actions";
import type { AccountFormState } from "@/lib/account-validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Feedback({ state }: { state: AccountFormState }) {
  return <>{state.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm leading-7 text-destructive">{state.error}</p>}{state.success && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm leading-7 text-emerald-700 dark:text-emerald-400">{state.success}</p>}</>;
}

export default function ProfileForms({ name, email, mobileNumber }: { name: string; email: string; mobileNumber: string }) {
  const [profileState, profileAction, profilePending] = useActionState(updateProfile, {});
  return <div className="space-y-6">
    <form action={profileAction} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6" aria-label="ویرایش اطلاعات حساب">
      <h2 className="text-lg font-black">اطلاعات شخصی</h2>
      <div className="grid gap-5 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="profile-name">نام و نام خانوادگی</Label><Input id="profile-name" name="name" defaultValue={name} minLength={2} maxLength={50} autoComplete="name" required /></div><div className="space-y-2"><Label htmlFor="profile-mobile">شماره موبایل</Label><Input id="profile-mobile" value={mobileNumber} dir="ltr" readOnly aria-describedby="mobile-help" /><p id="mobile-help" className="text-xs leading-6 text-muted-foreground">برای تغییر شماره ورود، با پشتیبانی تماس بگیرید.</p></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-email">ایمیل (اختیاری)</Label><Input id="profile-email" name="email" type="email" defaultValue={email} dir="ltr" maxLength={254} autoComplete="email" /></div></div>
      <Feedback state={profileState} /><Button type="submit" disabled={profilePending}>{profilePending ? "در حال ذخیره…" : "ذخیره اطلاعات"}</Button>
    </form>
  </div>;
}
