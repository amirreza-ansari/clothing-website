"use client";

import { useActionState, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { requestOtp, verifyOtp, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthFormState = { step: "mobile" };

export function LoginForm({ next = "/" }: { next?: string }) {
  const [requestState, requestAction, requestPending] = useActionState(requestOtp, initialState);
  const [verifyState, verifyAction, verifyPending] = useActionState(verifyOtp, initialState);
  const [mobileNumber, setMobileNumber] = useState("");
  const step = requestState.step === "code" ? "code" : "mobile";
  const error = step === "code" ? verifyState.error || requestState.error : requestState.error;

  return (
    <div className="mt-7 space-y-5 text-right">
      {step === "mobile" ? (
        <form action={requestAction} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="mobileNumber">شماره موبایل</Label>
            <Input id="mobileNumber" name="mobileNumber" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" maxLength={14} className="rounded-xl text-left" required value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} />
          </div>
          {error ? <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm leading-6 text-destructive">{error}</p> : null}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={requestPending}>
            {requestPending ? <><LoaderCircle className="animate-spin" />در حال ارسال کد...</> : "دریافت کد ورود"}
          </Button>
        </form>
      ) : (
        <form action={verifyAction} className="space-y-5">
          <input type="hidden" name="mobileNumber" value={requestState.mobileNumber ?? mobileNumber} />
          <input type="hidden" name="next" value={next} />
          <div className="rounded-xl bg-primary/5 p-3 text-sm leading-7">کد ورود به شماره <bdi dir="ltr">{requestState.mobileNumber ?? mobileNumber}</bdi> ارسال شد.</div>
          <div className="space-y-2">
            <Label htmlFor="code">کد ورود</Label>
            <Input id="code" name="code" type="tel" inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="۱۲۳۴۵۶" maxLength={6} className="rounded-xl text-left tracking-[0.35em]" required autoFocus />
          </div>
          {error ? <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm leading-6 text-destructive">{error}</p> : null}
          <Button type="submit" className="h-12 w-full rounded-xl" disabled={verifyPending}>
            {verifyPending ? <><LoaderCircle className="animate-spin" />در حال ورود...</> : "تأیید و ورود"}
          </Button>
          <button type="button" className="w-full text-center text-sm font-bold text-primary" onClick={() => window.location.reload()}>تغییر شماره یا ارسال دوباره کد</button>
        </form>
      )}
      <p className="pt-1 text-center text-sm text-muted-foreground">ورود با کد یک‌بارمصرف پیامکی انجام می‌شود.</p>
    </div>
  );
}
