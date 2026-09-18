import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RequestError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-10 text-center text-foreground">
      <span className="mb-4 rounded-2xl bg-primary/10 p-3 text-primary"><WifiOff className="size-6" /></span>
      <h2 className="font-extrabold">دریافت اطلاعات انجام نشد</h2>
      <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">{message ?? "مشکلی موقت پیش آمده است. لطفاً دوباره تلاش کنید."}</p>
      <Button type="button" variant="outline" onClick={onRetry} className="mt-5 gap-2"><RefreshCw className="size-4" />تلاش دوباره</Button>
    </div>
  );
}
