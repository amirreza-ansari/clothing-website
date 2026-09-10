"use client";

import { useState } from "react";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FAQ } from "@/types/product-detail";

interface FaqAccordionProps {
  faqs: FAQ[];
  totalCount?: number;
}

export default function FaqAccordion({ faqs, totalCount = 45 }: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion className="size-5 text-primary" />
          <h2 className="text-lg font-black text-foreground">سوالات متداول</h2>
        </div>
        <button
          type="button"
          className="text-xs font-bold text-primary transition-colors hover:text-primary/80"
        >
          مشاهده همه ({totalCount.toLocaleString("fa-IR")})
        </button>
      </div>

      <div className="divide-y divide-border">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;

          return (
            <div key={faq.id}>
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 px-4 py-4 text-right sm:px-5"
              >
                <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-black text-primary">
                  پرسش
                </span>
                <span className="flex-1 text-sm font-bold leading-6 text-foreground">
                  {faq.question}
                </span>
                <ChevronDown
                  className={cn(
                    "size-5 shrink-0 text-muted-foreground transition-transform duration-200",
                    isOpen && "rotate-180 text-primary",
                  )}
                />
              </button>

              {isOpen ? (
                <div className="px-4 pb-5 pr-[4.5rem] sm:px-5 sm:pr-[5rem]">
                  <p className="rounded-xl bg-muted p-4 text-sm leading-7 text-muted-foreground">
                    {faq.answer}
                  </p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
