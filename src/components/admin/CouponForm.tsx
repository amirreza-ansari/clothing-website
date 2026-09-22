"use client";

import { useState } from "react";
import ActionForm from "@/components/admin/ActionForm";
import { saveCoupon } from "@/app/admin/coupon-actions";

type CouponInput = {
  id?: string; code: string; kind: string; value: string; minSubtotal: string;
  maxDiscount: string; startsAt: string; expiresAt: string; isActive: boolean;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block min-w-0 space-y-2 text-xs font-medium text-muted-foreground"><span>{label}</span>{children}</label>;
}

export default function CouponForm({ coupon }: { coupon?: CouponInput }) {
  const [values, setValues] = useState<CouponInput>(coupon ?? {
    code: "", kind: "percent", value: "", minSubtotal: "0", maxDiscount: "", startsAt: "", expiresAt: "", isActive: true,
  });
  const field = (name: "code" | "kind" | "value" | "minSubtotal" | "maxDiscount" | "startsAt" | "expiresAt") => ({
    name, value: values[name], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((previous) => ({ ...previous, [name]: event.target.value })),
  });
  return (
    <ActionForm mentorId="coupon" action={saveCoupon} label={coupon ? "ذخیره تخفیف" : "ساخت کد تخفیف"}>
      {coupon && <input type="hidden" name="id" value={coupon.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="کد تخفیف"><input {...field("code")} dir="ltr" required minLength={3} maxLength={40} placeholder="LAPIRAN10" /></Field>
        <Field label="نوع تخفیف"><select {...field("kind")}><option value="percent">درصدی</option><option value="fixed">مبلغ ثابت (تومان)</option></select></Field>
        <Field label="مقدار تخفیف (درصد یا تومان)"><input {...field("value")} type="number" required min={1} max={1_000_000_000_000} step={1} /></Field>
        <Field label="حداقل خرید پس از تخفیف کالا (تومان)"><input {...field("minSubtotal")} type="number" min={0} max={1_000_000_000_000} step={1} /></Field>
        <Field label="سقف تخفیف (تومان، اختیاری)"><input {...field("maxDiscount")} type="number" min={1} max={1_000_000_000_000} step={1} /></Field>
        <div />
        <Field label="شروع اعتبار (میلادی، اختیاری)"><input {...field("startsAt")} type="date" dir="ltr" /></Field>
        <Field label="پایان اعتبار (میلادی، اختیاری)"><input {...field("expiresAt")} type="date" dir="ltr" /></Field>
      </div>
      <p className="text-xs leading-6 text-muted-foreground">اعتبار از ابتدای روز شروع تا پایان روز آخر به وقت ایران است. فیلد خالی یعنی بدون محدودیت. هزینه بسته‌بندی مشمول تخفیف نیست.</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" checked={values.isActive} onChange={(event) => setValues((previous) => ({ ...previous, isActive: event.target.checked }))} />فعال</label>
    </ActionForm>
  );
}
