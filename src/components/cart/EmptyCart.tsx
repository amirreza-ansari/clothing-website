import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
      <div className="mb-4 flex size-20 items-center justify-center rounded-3xl bg-muted text-primary">
        <ShoppingBag className="size-10" />
      </div>

      <h2 className="text-xl font-black text-foreground sm:text-2xl">
        سبد خرید شما خالی است
      </h2>
      <p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">
        هنوز کالایی به سبد خرید اضافه نکرده‌اید. برای شروع، جدیدترین
        لپ‌تاپ‌ها و پیشنهادهای ویژه ما را مشاهده کنید.
      </p>

      <Button asChild className="mt-6 h-12 gap-2 px-6">
        <Link href="/category/laptop">
          <ShoppingBag className="size-4" />
          مشاهده لپ‌تاپ‌ها
        </Link>
      </Button>
    </div>
  );
}
