"use client";

import { useActionState } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { loginUser, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/PasswordInput";

const initialState: AuthFormState = {};

export function LoginForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState(loginUser, initialState);

  return (
    <form action={formAction} className="mt-7 space-y-5 text-right">
      <input type="hidden" name="next" value={next} />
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
          autoComplete="current-password"
          placeholder="حداقل ۶ کاراکتر"
          minLength={6}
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
            در حال ورود...
          </>
        ) : (
          "ورود به حساب"
        )}
      </Button>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        حساب کاربری ندارید؟{" "}
        <Link
          href={next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className="font-bold text-primary transition-colors hover:text-primary/80"
        >
          ثبت‌نام کنید
        </Link>
      </p>
    </form>
  );
}
