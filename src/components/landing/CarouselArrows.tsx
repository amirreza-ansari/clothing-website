"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CarouselArrowsProps {
  onPrevious: () => void;
  onNext: () => void;
  previousLabel: string;
  nextLabel: string;
  controls: string;
  disabled?: boolean;
  centerClassName?: string;
}

export default function CarouselArrows({
  onPrevious,
  onNext,
  previousLabel,
  nextLabel,
  controls,
  disabled = false,
  centerClassName = "top-1/2",
}: CarouselArrowsProps) {
  const buttonClassName = cn(
    "absolute z-20 hidden size-11 sm:flex -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-lg backdrop-blur-sm transition-colors hover:border-primary/40 hover:bg-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40",
    centerClassName,
  );

  return (
    <>
      <button
        type="button"
        onClick={onPrevious}
        aria-label={previousLabel}
        aria-controls={controls}
        disabled={disabled}
        className={cn(buttonClassName, "-right-2 sm:-right-3")}
      >
        <ChevronRight className="size-5" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label={nextLabel}
        aria-controls={controls}
        disabled={disabled}
        className={cn(buttonClassName, "-left-2 sm:-left-3")}
      >
        <ChevronLeft className="size-5" />
      </button>
    </>
  );
}
