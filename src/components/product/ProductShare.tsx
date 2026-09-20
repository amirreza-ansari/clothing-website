"use client";

import { useRef, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import SocialIcon from "@/components/ui/SocialIcon";

const instagramInbox = "https://www.instagram.com/direct/inbox/";
const socialClassName = "flex min-h-24 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-muted/40 px-2 py-4 text-xs font-bold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function ProductShare({ name, slug }: { name: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nativeShare, setNativeShare] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function changeOpen(value: boolean) {
    if (value) {
      // Share only the product route, without tracking parameters or page anchors.
      setUrl(new URL(`/product/${encodeURIComponent(slug)}`, window.location.origin).href);
      setNativeShare(typeof navigator.share === "function");
      setMessage("");
      setCopied(false);
    }
    setOpen(value);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setMessage("لینک محصول کپی شد.");
      return true;
    } catch {
      setCopied(false);
      inputRef.current?.focus();
      inputRef.current?.select();
      setMessage("کپی خودکار انجام نشد؛ لینک محصول را از کادر زیر انتخاب و کپی کنید.");
      return false;
    }
  }

  async function shareInstagram() {
    setBusy(true);
    // Reserve the tab during the click so clipboard permission does not cause a popup block.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    if (await copyLink()) {
      if (tab) tab.location.replace(instagramInbox);
      setMessage(tab
        ? "لینک کپی شد؛ آن را در گفت‌وگوی دلخواه در اینستاگرام جای‌گذاری کنید."
        : "لینک کپی شد؛ با گزینه «باز کردن اینستاگرام» آن را در دایرکت ارسال کنید.");
    } else {
      tab?.close();
    }
    setBusy(false);
  }

  async function shareWithDevice() {
    setBusy(true);
    try {
      await navigator.share({ title: name, text: name, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("اشتراک‌گذاری انجام نشد؛ لینک محصول را کپی کنید.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" className="ms-auto" aria-label="اشتراک‌گذاری محصول">
          <Share2 aria-hidden="true" />
          اشتراک‌گذاری
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" />
        <Dialog.Content dir="rtl" className="fixed left-1/2 top-1/2 z-[100] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-border bg-card p-5 text-right text-foreground shadow-2xl sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-extrabold">اشتراک‌گذاری محصول</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="بستن اشتراک‌گذاری"><X aria-hidden="true" /></Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-2 text-sm leading-7 text-muted-foreground">
            این محصول را برای دوستانتان بفرستید.
          </Dialog.Description>
          <p className="mt-3 break-words text-sm font-bold leading-7">{name}</p>

          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(`${name}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className={socialClassName} aria-label="اشتراک‌گذاری در واتساپ">
              <SocialIcon name="whatsapp" className="size-8 text-[#25D366]" />
              واتساپ
            </a>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(name)}`} target="_blank" rel="noopener noreferrer" className={socialClassName} aria-label="اشتراک‌گذاری در تلگرام">
              <SocialIcon name="telegram" className="size-8 text-[#26A5E4]" />
              تلگرام
            </a>
            <button type="button" onClick={shareInstagram} disabled={busy} className={`${socialClassName} disabled:opacity-50`} aria-label="کپی لینک و باز کردن اینستاگرام" aria-describedby="instagram-share-help">
              <SocialIcon name="instagram" className="size-8 text-[#FF0069]" />
              اینستاگرام
            </button>
          </div>

          <p id="instagram-share-help" className="mt-4 text-xs leading-6 text-muted-foreground">
            برای ارسال در اینستاگرام، لینک کپی می‌شود؛ آن را در دایرکت شخص دلخواه جای‌گذاری کنید.{" "}
            <a href={instagramInbox} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline underline-offset-4">باز کردن اینستاگرام</a>
          </p>
          <div className="mt-5 border-t border-border pt-5">
            <label htmlFor="product-share-url" className="text-xs font-bold">لینک محصول</label>
            <input ref={inputRef} id="product-share-url" type="text" dir="ltr" readOnly value={url} onFocus={(event) => event.currentTarget.select()} className="mt-2 h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <Button variant="outline" onClick={() => void copyLink()} disabled={busy} className="mt-3 w-full">
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "لینک کپی شد" : "کپی لینک"}
            </Button>
            {nativeShare && <Button variant="ghost" onClick={shareWithDevice} disabled={busy} className="mt-2 w-full"><Share2 aria-hidden="true" />اشتراک‌گذاری با سایر برنامه‌ها</Button>}
          </div>
          <p role="status" aria-live="polite" className="mt-3 text-xs leading-6 text-muted-foreground">{message}</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
