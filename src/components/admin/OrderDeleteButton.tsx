"use client";

import { useEffect, useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { deleteOrder } from "@/app/admin/manage-actions";
import type { ActionResult } from "@/components/admin/ActionForm";
import { cn } from "@/lib/utils";

export default function OrderDeleteButton({
  orderId,
  receiverName,
}: {
  orderId: string;
  receiverName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (_previous: ActionResult, data: FormData) => deleteOrder(_previous, data),
    {},
  );

  useEffect(() => {
    if (!state.success || pending) return;
    router.refresh();
  }, [pending, router, state.success]);

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-destructive/25 px-3 text-xs font-bold text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          حذف سفارش
        </button>
      </AlertDialog.Trigger>

      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm" />
        <AlertDialog.Content
          dir="rtl"
          className="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-border bg-card p-6 text-right shadow-2xl outline-none sm:p-7"
        >
          <AlertDialog.Cancel asChild>
            <button
              type="button"
              aria-label="بستن پنجره حذف سفارش"
              className="absolute left-4 top-4 flex size-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </AlertDialog.Cancel>

          <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-7" aria-hidden="true" />
          </div>
          <AlertDialog.Title className="mt-5 text-xl font-black">
            حذف این سفارش انجام شود؟
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-3 text-sm leading-7 text-muted-foreground">
            سفارش ثبت‌شده برای <strong className="text-foreground">{receiverName}</strong> از فهرست مدیریت حذف می‌شود و این کار قابل بازگشت نیست.
          </AlertDialog.Description>

          {state.error && (
            <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-xs leading-6 text-destructive">
              {state.error}
            </p>
          )}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
            <AlertDialog.Cancel asChild>
              <button
                type="button"
                disabled={pending}
                className="min-h-11 rounded-xl border border-border px-5 text-sm font-bold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
              >
                انصراف
              </button>
            </AlertDialog.Cancel>
            <form action={formAction}>
              <input type="hidden" name="id" value={orderId} />
              <AlertDialog.Action asChild>
                <button
                  type="submit"
                  disabled={pending}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-destructive px-5 text-sm font-bold text-white transition-colors hover:bg-destructive/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto",
                    pending && "cursor-wait opacity-60",
                  )}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  {pending ? "در حال حذف…" : "بله، حذف شود"}
                </button>
              </AlertDialog.Action>
            </form>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
