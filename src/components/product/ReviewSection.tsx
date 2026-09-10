import { BadgeCheck, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { Review } from "@/types/product-detail";

interface ReviewSectionProps {
  reviews: Review[];
  rating: number;
  totalCount?: number;
}

const distribution = [
  { stars: 5, percent: 68 },
  { stars: 4, percent: 21 },
  { stars: 3, percent: 7 },
  { stars: 2, percent: 2 },
  { stars: 1, percent: 2 },
];

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-0.5 text-amber-400", className)}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className="size-4"
          fill={index < Math.round(rating) ? "currentColor" : "none"}
        />
      ))}
    </div>
  );
}

export default function ReviewSection({
  reviews,
  rating,
  totalCount = 122,
}: ReviewSectionProps) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="text-lg font-black text-foreground">نظرات کاربران</h2>
        <button
          type="button"
          className="text-xs font-bold text-primary transition-colors hover:text-primary/80"
        >
          مشاهده همه ({totalCount.toLocaleString("fa-IR")})
        </button>
      </div>

      <div className="grid gap-5 border-b border-border p-4 sm:grid-cols-[auto_1fr] sm:p-5">
        <div className="flex items-center gap-4 rounded-2xl bg-muted p-4 sm:flex-col sm:items-center sm:justify-center sm:text-center">
          <div className="text-4xl font-black text-foreground">
            {formatNumber(rating)}
            <span className="mr-1 text-sm font-bold text-muted-foreground">از ۵</span>
          </div>
          <Stars rating={rating} />
        </div>

        <div className="space-y-2.5">
          {distribution.map((item) => (
            <div key={item.stars} className="flex items-center gap-3">
              <span className="flex w-5 shrink-0 items-center gap-0.5 text-xs font-bold text-muted-foreground">
                {formatNumber(item.stars)}
                <Star className="size-3 text-amber-400" fill="currentColor" />
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
              <span className="w-9 text-left text-xs font-bold text-muted-foreground">
                {formatNumber(item.percent)}٪
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {reviews.map((review) => (
          <article key={review.id} className="rounded-2xl border border-border p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-primary">
                {review.author.charAt(0)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-extrabold text-foreground">
                    {review.author}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <BadgeCheck className="size-3" />
                    خریدار
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <Stars rating={review.rating} className="[&_svg]:size-3.5" />
                  <span className="text-xs text-muted-foreground">{review.timeAgo}</span>
                </div>

                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {review.comment}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
