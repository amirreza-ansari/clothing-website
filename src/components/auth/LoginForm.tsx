"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock3, LoaderCircle, Pencil, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { requestOtp, verifyOtp, type AuthFormState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeDigits } from "@/lib/mobile";
import { OTP_LENGTH, type OtpChallenge } from "@/lib/otp-policy";

const persianDigits = (value: string) => value.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
const countdown = (seconds: number) => persianDigits(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`);
const inputDigits = (value: string) => normalizeDigits(value).replace(/\D/g, "").slice(0, OTP_LENGTH);

type LoginState = AuthFormState & { receivedAt?: number; revision: number };

export function LoginForm({ next = "/" }: { next?: string }) {
  const [entry, setEntry] = useState({ revision: 0, mobileNumber: "" });
  return <LoginFlow key={entry.revision} next={next} initialMobile={entry.mobileNumber} onEdit={(mobileNumber) => setEntry({ revision: entry.revision + 1, mobileNumber })} />;
}

function LoginFlow({ next, initialMobile, onEdit }: { next: string; initialMobile: string; onEdit: (mobile: string) => void }) {
  const [mobileNumber, setMobileNumber] = useState(initialMobile);
  const [state, action, pending] = useActionState<LoginState, FormData>(async (previous, data) => {
    if (data.get("intent") === "verify") {
      const result = await verifyOtp({}, data);
      return { ...previous, error: result.error, codeExpired: result.codeExpired };
    }
    const result = await requestOtp({}, data);
    if (result.challenge) return { ...result, receivedAt: Date.now(), revision: previous.revision + 1 };
    return { ...previous, error: result.error, codeExpired: result.codeExpired ?? previous.codeExpired };
  }, { revision: 0 });

  return (
    <div className="text-right">
      <div className="mb-7 flex items-center gap-2 text-xs font-semibold" aria-label="مراحل ورود">
        <span className="flex items-center gap-2 text-primary"><span className="flex size-6 items-center justify-center rounded-full bg-primary/10">۱</span>شماره موبایل</span>
        <span className="h-px flex-1 bg-border" />
        <span className={`flex items-center gap-2 ${state.challenge ? "text-primary" : "text-muted-foreground"}`}><span className={`flex size-6 items-center justify-center rounded-full ${state.challenge ? "bg-primary/10" : "bg-muted"}`}>۲</span>تأیید کد</span>
      </div>
      {state.challenge ? (
        <CodeStep key={state.revision} challenge={state.challenge} receivedAt={state.receivedAt!} next={next} action={action} pending={pending} error={state.error} codeExpired={state.codeExpired} onEdit={onEdit} />
      ) : (
        <>
          <span className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Smartphone className="size-6" aria-hidden="true" /></span>
          <h1 className="text-2xl font-black">ورود یا ثبت‌نام</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">شماره موبایل خود را وارد کنید؛ کد ورود را برایتان پیامک می‌کنیم.</p>
          <form action={action} className="mt-7 space-y-5" aria-label="دریافت کد ورود" aria-busy={pending}>
            <div className="space-y-2.5">
              <Label htmlFor="mobileNumber">شماره موبایل</Label>
              <Input id="mobileNumber" name="mobileNumber" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" maxLength={18} className="h-14 rounded-xl text-left text-lg tracking-wider" required value={mobileNumber} disabled={pending} onChange={(event) => setMobileNumber(event.target.value)} />
            </div>
            <ErrorMessage error={state.error} />
            <Button type="submit" className="h-12 w-full rounded-xl" disabled={pending}>
              {pending ? <><LoaderCircle className="animate-spin" aria-hidden="true" />در حال ارسال کد...</> : <>دریافت کد ورود<ArrowLeft aria-hidden="true" /></>}
            </Button>
          </form>
          <p className="mt-5 text-xs leading-6 text-muted-foreground">اگر حساب ندارید، با تأیید شماره موبایل، حساب شما ساخته می‌شود.</p>
        </>
      )}
      <p className="mt-7 flex items-center justify-center gap-2 border-t border-border pt-5 text-xs text-muted-foreground"><ShieldCheck className="size-4 text-primary" aria-hidden="true" />کد ورود را در اختیار دیگران قرار ندهید.</p>
    </div>
  );
}

function ErrorMessage({ error }: { error?: string }) {
  return error ? <p id="login-error" role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm leading-7 text-destructive">{error}</p> : null;
}

function CodeStep({ challenge, receivedAt, next, action, pending, error, codeExpired, onEdit }: {
  challenge: OtpChallenge; receivedAt: number; next: string; action: (data: FormData) => void;
  pending: boolean; error?: string; codeExpired?: boolean; onEdit: (mobile: string) => void;
}) {
  const [now, setNow] = useState(receivedAt);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  // Use server-relative deadlines so a phone with an incorrect clock still shows
  // the right duration. Recalculate from time, rather than decrementing a counter.
  const serverNow = challenge.serverNow + now - receivedAt;
  const remaining = Math.max(0, Math.ceil((challenge.expiresAt - serverNow) / 1000));
  const resendRemaining = Math.max(0, Math.ceil((challenge.resendAt - serverNow) / 1000));
  const expired = codeExpired || remaining === 0;
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", tick); };
  }, []);

  function enter(index: number, raw: string) {
    const value = inputDigits(raw);
    const start = value.length === OTP_LENGTH ? 0 : index;
    setDigits((current) => {
      const updated = [...current];
      if (!value) updated[index] = "";
      else value.slice(0, OTP_LENGTH - start).split("").forEach((digit, offset) => { updated[start + offset] = digit; });
      return updated;
    });
    if (value) inputs.current[Math.min(start + value.length, OTP_LENGTH - 1)]?.focus();
  }

  return (
    <>
      <span className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck className="size-6" aria-hidden="true" /></span>
      <h1 className="text-2xl font-black">کد ورود را وارد کنید</h1>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">کد شش‌رقمی به شماره <bdi dir="ltr" className="font-bold text-foreground">{persianDigits(challenge.mobileNumber)}</bdi> پیامک شد.</p>
      <button type="button" onClick={() => onEdit(challenge.mobileNumber)} disabled={pending} className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-primary disabled:opacity-50"><Pencil className="size-3.5" aria-hidden="true" />ویرایش شماره موبایل</button>
      <form action={action} className="mt-5 space-y-5" aria-label="تأیید کد ورود" aria-busy={pending}>
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="mobileNumber" value={challenge.mobileNumber} />
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="code" value={digits.join("")} />
        <fieldset disabled={pending || expired}>
          <legend className="mb-3 text-sm font-semibold">کد ورود شش‌رقمی</legend>
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5" dir="ltr">
            {digits.map((digit, index) => (
              <input key={index} ref={(element) => { inputs.current[index] = element; }} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} autoFocus={index === 0} maxLength={OTP_LENGTH} value={digit}
                aria-label={`رقم ${persianDigits(String(index + 1))} کد ورود`} aria-invalid={Boolean(error)} aria-describedby={error ? "login-error" : undefined}
                onChange={(event) => enter(index, event.target.value)} onFocus={(event) => event.target.select()}
                onPaste={(event) => { event.preventDefault(); enter(index, event.clipboardData.getData("text")); }}
                onKeyDown={(event) => {
                  if (event.key === "Backspace" && !digits[index] && index > 0) { event.preventDefault(); enter(index - 1, ""); inputs.current[index - 1]?.focus(); }
                  if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); inputs.current[Math.min(OTP_LENGTH - 1, Math.max(0, index + (event.key === "ArrowLeft" ? -1 : 1)))]?.focus(); }
                }}
                className="aspect-square w-full min-w-0 rounded-xl border border-input bg-background text-center text-xl font-bold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:opacity-50 aria-invalid:border-destructive sm:text-2xl" />
            ))}
          </div>
        </fieldset>
        <div className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs ${expired ? "bg-destructive/5 text-destructive" : "bg-muted text-muted-foreground"}`}>
          <Clock3 className="size-4" aria-hidden="true" />
          {expired ? <span role="status">کد قابل استفاده نیست؛ کد جدید دریافت کنید.</span> : <><span>زمان باقی‌مانده اعتبار کد</span><span role="timer" aria-label="زمان باقی‌مانده اعتبار کد" dir="ltr" className="text-sm font-bold tabular-nums text-foreground">{countdown(remaining)}</span></>}
        </div>
        <ErrorMessage error={error} />
        <Button type="submit" className="h-12 w-full rounded-xl" disabled={pending || expired || digits.join("").length !== OTP_LENGTH}>
          {pending ? <><LoaderCircle className="animate-spin" aria-hidden="true" />در حال بررسی...</> : <>تأیید و ورود<ArrowLeft aria-hidden="true" /></>}
        </Button>
      </form>
      <form action={action} className="mt-4 flex flex-wrap items-center justify-center gap-x-2 text-xs text-muted-foreground" aria-label="ارسال دوباره کد">
        <input type="hidden" name="mobileNumber" value={challenge.mobileNumber} />
        <span>کد را دریافت نکردید؟</span>
        <Button type="submit" variant="ghost" size="sm" disabled={pending || resendRemaining > 0} className="gap-1.5 px-2 text-xs text-primary">
          <RefreshCw className="size-3.5" aria-hidden="true" />ارسال دوباره کد{resendRemaining > 0 && <bdi dir="ltr">({countdown(resendRemaining)})</bdi>}
        </Button>
      </form>
      <button type="button" onClick={() => onEdit(challenge.mobileNumber)} disabled={pending} className="mx-auto mt-3 flex min-h-10 items-center justify-center gap-1 text-xs text-muted-foreground disabled:opacity-50"><ArrowRight className="size-3.5" aria-hidden="true" />بازگشت</button>
    </>
  );
}
