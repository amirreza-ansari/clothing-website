"use client";

import { Dialog } from "radix-ui";
import { SlidersHorizontal, X } from "lucide-react";

interface MobileFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  showClear: boolean;
  onClear: () => void;
  children: React.ReactNode;
}

export default function MobileFilterDrawer({
  open,
  onOpenChange,
  activeCount,
  showClear,
  onClear,
  children,
}: MobileFilterDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-[80] flex max-h-[88dvh] flex-col rounded-t-3xl border-t border-border bg-card shadow-2xl outline-none">
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
            <Dialog.Title className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <SlidersHorizontal className="size-5 text-primary" />
              فیلترها
            </Dialog.Title>
            <Dialog.Close
              aria-label="بستن فیلترها"
              className="flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>

          <Dialog.Description className="sr-only">
            فیلتر محصولات بر اساس برند، محدوده قیمت و مشخصات فنی.
          </Dialog.Description>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-2">
            {showClear ? (
              <button
                type="button"
                onClick={onClear}
                className="mb-4 flex w-full items-center justify-between rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm font-bold text-destructive transition-colors hover:bg-destructive/10"
              >
                <span>پاک کردن فیلترها</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-white">
                  {activeCount}
                </span>
              </button>
            ) : null}
            {children}
          </div>
          <div className="shrink-0 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Dialog.Close className="flex min-h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">مشاهده محصولات</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
