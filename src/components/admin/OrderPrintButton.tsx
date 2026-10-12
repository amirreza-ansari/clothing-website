"use client";

import { Printer } from "lucide-react";

export default function OrderPrintButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await Promise.all([
          document.fonts.ready,
          ...Array.from(document.images, (image) => image.decode().catch(() => {})),
        ]);
        window.print();
      }}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white"
    >
      <Printer aria-hidden="true" className="size-4" />
      چاپ برگه ارسال
    </button>
  );
}
