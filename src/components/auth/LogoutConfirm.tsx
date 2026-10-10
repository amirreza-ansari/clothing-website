"use client";

import { useState } from "react";
import { AlertDialog } from "radix-ui";
import { LogOut, ShieldCheck, X } from "lucide-react";
import { logoutUser } from "@/app/(auth)/actions";
import { cn } from "@/lib/utils";

export default function LogoutConfirm({
  triggerClassName,
  label = "خروج از حساب کاربری",
  iconOnly = false,
}: {
  triggerClassName?: string;
  label?: string;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            iconOnly ? "size-10 justify-center" : "min-h-10 px-3",
            triggerClassName,
          )}
          aria-label={iconOnly ? label : undefined}
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          {!iconOnly && <span>{label}</span>}
        </button>
      </AlertDialog.Trigger>

      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm data-[state=closed]:animate-out data-[state=open]:animate-in" />
        <AlertDialog.Content
          dir="rtl"
          className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-border bg-card p-6 text-right shadow-2xl outline-none data-[state=closed]:animate-out data-[state=open]:animate-in sm:p-7"
        >
          <AlertDialog.Cancel asChild>
            <button
              type="button"
              aria-label="بستن پنجره خروج"
              className="absolute left-4 top-4 flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </AlertDialog.Cancel>

          <div className="flex size-14 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </div>
          <AlertDialog.Title className="mt-5 text-xl font-black">
            از حساب کاربری خارج می‌شوید؟
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-7 text-muted-foreground">
            برای حفظ امنیت حساب، پس از خروج برای مشاهده سفارش‌ها و اطلاعات حساب باید دوباره وارد شوید.
          </AlertDialog.Description>

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
            <AlertDialog.Cancel asChild>
              <button
                type="button"
                className="min-h-11 rounded-xl border border-border px-5 text-sm font-bold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                انصراف
              </button>
            </AlertDialog.Cancel>
            <form action={logoutUser}>
              <AlertDialog.Action asChild>
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-destructive px-5 text-sm font-bold text-white transition-colors hover:bg-destructive/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  بله، خارج می‌شوم
                </button>
              </AlertDialog.Action>
            </form>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
