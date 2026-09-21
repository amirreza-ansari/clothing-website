"use client";

import { useActionState } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { signupUser, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/PasswordInput";

const initialState: AuthFormState = {};

export function SignupForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signupUser, initialState);

  return (
    <form action={formAction} className="mt-7 space-y-5 text-right">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <Label htmlFor="name">نام کاربری</Label>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="username"
          placeholder="مثلاً امیر انصاری"
          minLength={2}
          maxLength={50}
          className="rounded-xl"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="mobileNumber">شماره موبایل</Label>
        <Input
          id="mobileNumber"
          name="mobileNumber"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          placeholder="۰۹۱۲۳۴۵۶۷۸۹"
          maxLength={14}
          className="rounded-xl text-left"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">رمز عبور</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="۸ تا ۱۲۸ کاراکتر"
          minLength={8}
          maxLength={128}
          className="rounded-xl"
          required
        />
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm leading-6 text-destructive"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        className="h-12 w-full rounded-xl"
        disabled={pending}
      >
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" />
            در حال ساخت حساب...
          </>
        ) : (
          "ساخت حساب کاربری"
        )}
      </Button>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        قبلاً ثبت‌نام کرده‌اید؟{" "}
        <Link
          href={next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`}
          className="font-bold text-primary transition-colors hover:text-primary/80"
        >
          وارد شوید
        </Link>
      </p>
    </form>
  );
}
