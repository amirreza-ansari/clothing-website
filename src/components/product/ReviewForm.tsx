"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { submitReview } from "@/app/product/review-actions";
import { Button } from "@/components/ui/button";

export default function ReviewForm({ productId, signedIn, status }: {
  productId: string;
  signedIn: boolean;
  status: "pending" | "approved" | "rejected" | null;
}) {
  const [state, action, pending] = useActionState(submitReview, {});
  const [ratingValue, setRatingValue] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const message = status === "approved" ? "دیدگاه شما تأیید و منتشر شده است."
    : status === "rejected" ? "دیدگاه شما بررسی شد و برای انتشار تأیید نشد."
    : "دیدگاه شما ثبت شده و در انتظار تأیید مدیر است.";
  return <div className="border-b border-border p-4 sm:p-5">
    <h3 className="mb-3 font-bold">دیدگاه شما</h3>
    {!signedIn ? <p className="text-sm leading-7 text-muted-foreground">برای ثبت دیدگاه، <Link href="/login" className="font-bold text-primary underline">وارد حساب کاربری شوید</Link>.</p>
      : status || state.success ? <div role="status" className="rounded-xl bg-primary/5 p-4 text-sm leading-7">{status ? message : state.success}<p className="mt-1 text-xs text-muted-foreground">هر کاربر برای هر محصول فقط یک دیدگاه می‌تواند ثبت کند.</p></div>
        : <form action={action} className="space-y-4">
          <input type="hidden" name="productId" value={productId} />
          <fieldset disabled={pending} className="space-y-4">
            <fieldset className="flex gap-1">
              <legend className="mb-2 text-sm">امتیاز شما</legend>
              {[1, 2, 3, 4, 5].map((rating) => (
                <label key={rating} className="relative flex size-11 items-center justify-center rounded-lg text-amber-400 transition-colors hover:bg-amber-400/10">
                  <input
                    type="radio"
                    name="rating"
                    value={rating}
                    aria-label={`${rating.toLocaleString("fa-IR")} ستاره`}
                    checked={ratingValue === rating}
                    onChange={() => setRatingValue(rating)}
                    required
                    className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-wait"
                  />
                  <span className="flex size-full items-center justify-center rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-50">
                    <Star
                      aria-hidden="true"
                      className="size-8"
                      fill={rating <= (ratingValue ?? 0) ? "currentColor" : "none"}
                      strokeWidth={1.75}
                    />
                  </span>
                </label>
              ))}
            </fieldset>
            <label className="block space-y-2 text-sm"><span>متن دیدگاه</span><textarea name="comment" value={comment} onChange={(event) => setComment(event.target.value)} required minLength={3} maxLength={2000} rows={4} className="block w-full rounded-xl border border-border bg-background p-3 leading-7" /></label>
            <p className="text-xs leading-6 text-muted-foreground">هر کاربر برای هر محصول فقط یک دیدگاه می‌تواند ثبت کند. دیدگاه شما پس از تأیید مدیر نمایش داده می‌شود.</p>
            <Button type="submit" disabled={pending}>{pending ? "در حال ثبت…" : "ثبت دیدگاه"}</Button>
          </fieldset>
          {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        </form>}
  </div>;
}
