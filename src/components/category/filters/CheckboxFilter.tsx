"use client";

import { useId } from "react";
import { Checkbox } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckboxFilterProps {
  value: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

export default function CheckboxFilter({
  value,
  checked,
  onCheckedChange,
  children,
  className,
}: CheckboxFilterProps) {
  const reactId = useId();
  const id = `${reactId}-${value}`;

  return (
    <label
      htmlFor={id}
      className={cn(
        "group flex cursor-pointer items-center gap-3 text-sm leading-6 text-foreground transition-colors hover:text-primary",
        className,
      )}
    >
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(nextChecked) => onCheckedChange(nextChecked === true)}
        className="size-5 shrink-0 rounded-md border border-input bg-card shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
      >
        <Checkbox.Indicator className="flex size-full items-center justify-center text-primary-foreground">
          <Check className="size-3.5" strokeWidth={3} />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}
