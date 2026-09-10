"use client";

import { Collapsible } from "radix-ui";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterSectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  count?: number;
  className?: string;
}

export default function FilterSection({
  title,
  children,
  defaultOpen = true,
  count,
  className,
}: FilterSectionProps) {
  return (
    <Collapsible.Root
      defaultOpen={defaultOpen}
      className={cn("py-5 first:pt-0 last:pb-0", className)}
    >
      <Collapsible.Trigger className="group flex w-full items-center justify-between gap-3 text-sm font-bold text-foreground">
        <span className="flex items-center gap-2">
          {title}
          {count ? (
            <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
              {count}
            </span>
          ) : null}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </Collapsible.Trigger>
      <Collapsible.Content className="pt-4">{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}
