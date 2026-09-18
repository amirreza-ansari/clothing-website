"use client";
import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
export default function ShareArticle({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  async function share(copy: boolean) {
    try {
      if (!copy && navigator.share)
        await navigator.share({ title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setMessage("پیوند کپی شد.");
      }
    } catch {
      setMessage("اشتراک‌گذاری انجام نشد؛ پیوند را از نوار نشانی کپی کنید.");
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <span className="font-bold">اشتراک‌گذاری مقاله</span>
      <button
        type="button"
        onClick={() => share(false)}
        className="blog-page-link gap-2"
      >
        <Share2 size={15} />
        اشتراک‌گذاری
      </button>
      <button
        type="button"
        onClick={() => share(true)}
        className="blog-page-link gap-2"
      >
        <Copy size={15} />
        کپی پیوند
      </button>
      <span role="status">{message}</span>
    </div>
  );
}
