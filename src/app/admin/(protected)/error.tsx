"use client";
import { TriangleAlert } from "lucide-react";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="admin-panel mx-auto flex max-w-xl flex-col items-center gap-4 py-14 text-center">
      <TriangleAlert className="size-10 text-orange-500" />
      <h1 className="text-lg font-bold">اطلاعات بارگذاری نشد</h1>
      <p className="text-sm leading-7 text-muted-foreground">
        اتصال به سرور یا پایگاه داده برقرار نشد. دوباره تلاش کنید.
      </p>
      <button onClick={reset} className="admin-button">
        تلاش دوباره
      </button>
    </div>
  );
}
