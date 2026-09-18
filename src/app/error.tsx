"use client";

import Link from "next/link";
import RequestError from "@/components/feedback/RequestError";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main dir="rtl" className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center gap-6 px-4 py-12">
      <RequestError onRetry={retry} />
      <Link href="/" className="text-center text-sm font-bold text-primary">بازگشت به فروشگاه</Link>
    </main>
  );
}
