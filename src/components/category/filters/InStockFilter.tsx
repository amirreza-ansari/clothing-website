"use client";

import { Switch } from "radix-ui";

interface InStockFilterProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export default function InStockFilter({
  checked,
  onCheckedChange,
}: InStockFilterProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm leading-6 text-foreground">
        فقط کالاهای موجود
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        dir="rtl"
        className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-primary"
      >
        <Switch.Thumb className="pointer-events-none absolute right-0.5 top-0.5 block size-5 rounded-full bg-card shadow-sm transition-transform data-[state=checked]:-translate-x-5" />
      </Switch.Root>
    </div>
  );
}
