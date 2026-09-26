"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpecItem } from "@/types/product-detail";

const INITIAL_SPEC_COUNT = 6;

interface SpecsTableProps {
  specs: SpecItem[];
}

export default function SpecsTable({ specs }: SpecsTableProps) {
  const [expanded, setExpanded] = useState(false);
  const tableId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const canExpand = specs.length > INITIAL_SPEC_COUNT;
  const lastVisibleIndex = expanded ? specs.length - 1 : Math.min(specs.length, INITIAL_SPEC_COUNT) - 1;

  const toggleExpanded = () => {
    // Keep the specifications in view when collapsing a long table.
    if (expanded && sectionRef.current && sectionRef.current.getBoundingClientRect().top < 0) {
      sectionRef.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setExpanded((value) => !value);
  };

  return (
    <section ref={sectionRef} id="specs" className="mt-10 scroll-mt-48">
      <h2 className="mb-4 text-xl font-black text-foreground">جدول مشخصات فنی</h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table id={tableId} aria-label="مشخصات فنی محصول" className="w-full table-fixed border-collapse text-sm">
          <tbody>
            {specs.map((spec, index) => {
              const isLast = index === lastVisibleIndex;

              return (
                <tr key={spec.label} className={cn(index % 2 === 1 && "bg-muted/60", !expanded && index >= INITIAL_SPEC_COUNT && "hidden")}>
                  <th scope="row" className={cn("w-[34%] border-b border-border px-4 py-3.5 text-right align-top text-sm font-extrabold text-foreground sm:w-[30%]", isLast && "border-b-0")}>
                    {spec.label}
                  </th>
                  <td
                    className={cn(
                      "border-b border-border px-4 py-3.5 break-words text-left text-sm leading-7 text-muted-foreground",
                      isLast && "border-b-0",
                    )}
                    dir="ltr"
                  >
                    {spec.value}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {canExpand && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={tableId}
            onClick={toggleExpanded}
            className="flex min-h-14 w-full items-center justify-center gap-2 border-t border-border bg-primary/5 px-4 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            {expanded ? "نمایش مشخصات کمتر" : `نمایش همه مشخصات (${specs.length.toLocaleString("fa-IR")} ویژگی)`}
            <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", expanded && "rotate-180")} />
          </button>
        )}
      </div>
    </section>
  );
}
