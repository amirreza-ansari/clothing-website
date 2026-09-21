"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Dialog } from "radix-ui";
import {
  ArrowLeft,
  Headphones,
  Laptop,
  MessageCircle,
  Package,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import ProductImage from "@/components/catalog/ProductImage";
import { formatToman } from "@/lib/format";
import {
  CHAT_HISTORY_LIMIT,
  CHAT_MESSAGE_LIMIT,
  isChatResponse,
  isRecord,
} from "@/lib/chat/contracts";
import type { ChatMessage, ChatResponse } from "@/types/chat";

interface TranscriptMessage extends ChatMessage {
  response?: ChatResponse;
}
const STARTERS = [
  {
    icon: Laptop,
    label: "انتخاب لپ‌تاپ",
    message: "برای خرید لپ‌تاپ راهنمایی می‌خواهم.",
  },
  {
    icon: Package,
    label: "لوازم جانبی",
    message: "برای انتخاب لوازم جانبی کمک می‌خواهم.",
  },
  {
    icon: ShieldCheck,
    label: "ارسال و گارانتی",
    message: "شرایط ارسال و گارانتی محصولات چیست؟",
  },
];
const STORAGE_KEY = "lamerd-shopping-chat-v1";
const FALLBACK: ChatResponse = {
  status: "unavailable",
  products: [],
  answer:
    "ارتباط با مشاور برقرار نشد. کمی بعد دوباره تلاش کنید یا از بخش محصولات و پشتیبانی کمک بگیرید.",
};

function restoreMessages(): TranscriptMessage[] {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) || "[]",
    );
    if (!Array.isArray(stored)) return [];
    return stored
      .slice(-24)
      .filter(
        (m): m is TranscriptMessage =>
          isRecord(m) &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.length <= 1600 &&
          (m.response === undefined || isChatResponse(m.response)),
      );
  } catch {
    return [];
  }
}

export default function ChatPanel() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setMessages(restoreMessages());
      setReady(true);
    });
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    if (ready) {
      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(messages.slice(-24)),
        );
      } catch {
        /* Memory-only when storage is blocked. */
      }
    }
  }, [messages, ready]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy, open]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busyRef.current || !ready) return;
    busyRef.current = true;
    setBusy(true);
    setDraft("");
    const history = messages.slice(-CHAT_HISTORY_LIMIT).map((m) => ({
      role: m.role,
      content:
        `${m.content}${m.response?.products.length ? `\nگزینه‌ها: ${m.response.products.map((p, i) => `${i + 1}. ${p.name}`).join("؛ ")}` : ""}`.slice(
          0,
          1600,
        ),
    }));
    setMessages((previous) =>
      [...previous, { role: "user" as const, content: message }].slice(-24),
    );
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 85_000);
    let response = FALLBACK;
    try {
      const result = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          message,
          history,
          productIds:
            [...messages]
              .reverse()
              .find((m) => m.response?.products.length)
              ?.response?.products.map((p) => p.id) ?? [],
          ...(pathname.startsWith("/product/")
            ? {
                productSlug: decodeURIComponent(
                  pathname.slice("/product/".length),
                ),
              }
            : {}),
        }),
      });
      const data: unknown = await result.json();
      if (isChatResponse(data)) response = data;
    } catch {
      /* Render local help, never retry a potentially billed request. */
    } finally {
      clearTimeout(timeout);
    }
    if (controller.current !== abort) return;
    setMessages((previous) =>
      [
        ...previous,
        { role: "assistant" as const, content: response.answer, response },
      ].slice(-24),
    );
    busyRef.current = false;
    setBusy(false);
    input.current?.focus();
  }

  function clear() {
    if (busyRef.current) return;
    setMessages([]);
    setDraft("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Optional persistence. */
    }
    input.current?.focus();
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type='button'
          aria-label='مشاور خرید'
          className='group fixed right-4 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] z-40 flex size-12 items-center justify-center gap-3 rounded-full border border-white/20 bg-primary lg:h-auto lg:w-auto lg:py-2.5 lg:pr-2.5 lg:pl-5 text-white shadow-[0_8px_30px_-8px_rgba(0,102,255,0.65)] transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:right-6 lg:bottom-6'
        >
          <span className='flex size-10 items-center justify-center rounded-full bg-white/15'>
            <MessageCircle className='size-5' aria-hidden='true' />
          </span>
          <span className='hidden text-right lg:block'>
            <span className='block text-sm font-bold'>مشاور خرید</span>
            <span className='mt-0.5 block text-[10px] text-white/80'>
              کمک برای انتخاب بهتر
            </span>
          </span>
          <Sparkles className='hidden size-4 text-white/80 lg:block' aria-hidden='true' />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className='fixed inset-0 z-[85] bg-slate-950/35 backdrop-blur-[3px]' />
        <Dialog.Content
          dir='rtl'
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          className='fixed inset-x-0 bottom-0 z-[90] flex h-[min(90dvh,760px)] flex-col overflow-hidden rounded-t-[28px] border border-border bg-card text-foreground shadow-2xl outline-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[440px] sm:max-w-[calc(100vw-3rem)] sm:rounded-[28px]'
        >
          <header className='relative isolate shrink-0 overflow-hidden bg-gradient-to-bl from-primary to-[#0049b8] px-4 pt-5 pb-4 text-white'>
            <div
              aria-hidden='true'
              className='pointer-events-none absolute -top-16 -left-12 -z-10 size-48 rounded-full border-[24px] border-white/5'
            />
            <div className='flex items-center gap-3'>
              <span className='flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15'>
                <Sparkles className='size-5' aria-hidden='true' />
              </span>
              <div className='min-w-0 flex-1'>
                <Dialog.Title className='text-sm font-extrabold sm:text-base'>
                  مشاور خرید لپ ایران
                </Dialog.Title>
                <p className='mt-1 text-[11px] text-white/80'>
                  همراه شما، از سؤال تا انتخاب
                </p>
              </div>
              <div className='flex shrink-0 gap-0.5'>
                <button
                  type='button'
                  onClick={clear}
                  disabled={busy}
                  aria-label='پاک کردن گفتگو'
                  title='پاک کردن گفتگو'
                  className='rounded-xl p-2.5 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40'
                >
                  <Trash2 className='size-4' aria-hidden='true' />
                </button>
                <Dialog.Close
                  aria-label='بستن گفتگو'
                  className='rounded-xl p-2.5 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                >
                  <X className='size-5' aria-hidden='true' />
                </Dialog.Close>
              </div>
            </div>
            <div className='mt-4 flex items-center gap-2 text-[11px] text-white/90'>
              <span
                className='size-1.5 rounded-full bg-orange-300'
                aria-hidden='true'
              />
              پیشنهاد از میان محصولات فروشگاه
            </div>
          </header>
          <Dialog.Description className='shrink-0 border-b border-border bg-muted/40 px-4 py-2.5 text-[10px] leading-5 text-muted-foreground'>
            دستیار هوش مصنوعی؛ پاسخ‌ها ممکن است خطا داشته باشند. پیام‌ها برای
            این سرویس ارسال می‌شوند؛ اطلاعات شخصی و بانکی نفرستید.
          </Dialog.Description>
          <div
            role='log'
            aria-label='پیام‌های گفتگو'
            aria-live='polite'
            aria-relevant='additions'
            className='min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-gradient-to-b from-primary/[0.035] to-transparent p-4 text-sm leading-7 [scrollbar-width:thin]'
          >
            {!messages.length && (
              <div className='py-3'>
                <div className='relative mx-auto mb-4 flex size-16 items-center justify-center rounded-[22px] border border-primary/15 bg-primary/10 text-primary'>
                  <MessageCircle className='size-8' aria-hidden='true' />
                  <span className='absolute -right-1 -bottom-1 rounded-lg border-2 border-card bg-accent p-1 text-white'>
                    <Sparkles className='size-3' aria-hidden='true' />
                  </span>
                </div>
                <h2 className='text-center text-lg font-extrabold'>
                  انتخاب خوب، با یک گفت‌وگو
                </h2>
                <p className='mx-auto mt-2 max-w-80 text-center text-xs leading-6 text-muted-foreground'>
                  سلام! بگویید برای چه کاری و با چه بودجه‌ای دنبال محصول هستید
                  تا با هم گزینه‌های مناسب را پیدا کنیم.
                </p>
                <p className='mt-6 mb-2 text-[11px] font-medium text-muted-foreground'>
                  از اینجا شروع کنید
                </p>
                <div className='space-y-2'>
                  {STARTERS.map(({ icon: Icon, label, message }) => (
                    <button
                      key={label}
                      type='button'
                      onClick={() => {
                        setDraft(message);
                        input.current?.focus();
                      }}
                      className='group flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-right text-xs font-semibold transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                    >
                      <span className='rounded-xl bg-muted p-2 text-primary'>
                        <Icon className='size-4' aria-hidden='true' />
                      </span>
                      <span className='flex-1'>{label}</span>
                      <ArrowLeft
                        className='size-4 text-muted-foreground group-hover:text-primary'
                        aria-hidden='true'
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, index) => (
              <div key={index} className={m.role === "user" ? "mr-8" : "ml-2"}>
                <div
                  className={`mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground ${m.role === "user" ? "justify-end" : ""}`}
                >
                  {m.role === "assistant" && (
                    <Sparkles
                      className='size-3 text-primary'
                      aria-hidden='true'
                    />
                  )}
                  {m.role === "user" ? "شما" : "مشاور خرید"}
                </div>
                <p
                  className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 ${m.role === "user" ? "rounded-bl-md bg-primary text-white" : "rounded-tr-md border border-border/80 bg-card"}`}
                >
                  {m.content}
                </p>
                {Boolean(m.response?.products.length) && (
                  <p className='mt-4 mb-2 flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground'>
                    <Package className='size-3.5' aria-hidden='true' />
                    گزینه‌های پیشنهادی برای شما
                  </p>
                )}
                <div className='space-y-3'>
                  {m.response?.products.map((product) => (
                    <Link
                      key={product.id}
                      href={`/product/${encodeURIComponent(product.slug)}`}
                      onClick={() => setOpen(false)}
                      className='group block overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                    >
                      <div className='p-3'>
                        <div className='flex items-center gap-3'>
                          <div className='relative size-20 shrink-0 overflow-hidden rounded-xl border border-border/50 bg-muted/50 [&_span]:px-1 [&_span]:text-center [&_span]:text-[10px] [&_span]:leading-4 [&_svg]:size-6'>
                            <ProductImage
                              src={product.image}
                              alt={product.name}
                              sizes='80px'
                            />
                          </div>
                          <div className='min-w-0'>
                            <h3 className='text-xs leading-6 font-bold group-hover:text-primary'>
                              {product.name}
                            </h3>
                            <p className='mt-1 text-sm font-extrabold text-primary'>
                              {formatToman(product.price)}
                            </p>
                          </div>
                        </div>
                        {!!product.specs.length && (
                          <div className='mt-3 flex flex-wrap gap-1.5'>
                            {product.specs.map((spec, i) => (
                              <span
                                key={i}
                                className='rounded-md bg-muted px-2 py-0.5 text-[10px] leading-5 text-muted-foreground'
                              >
                                {spec}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className='mt-2 text-xs leading-6 text-muted-foreground'>
                          {product.reason}
                        </p>
                      </div>
                      <div className='flex items-center justify-between border-t border-primary/10 bg-primary/5 px-3 py-2 text-xs font-bold text-primary'>
                        <span>مشاهده محصول</span>
                        <ArrowLeft className='size-4' aria-hidden='true' />
                      </div>
                    </Link>
                  ))}
                </div>
                {Boolean(m.response?.products.length) && (
                  <p className='mt-2 text-[10px] leading-5 text-muted-foreground'>
                    قیمت و موجودی هنگام پاسخ بررسی شده‌اند؛ اطلاعات نهایی را در
                    صفحه محصول ببینید.
                  </p>
                )}
              </div>
            ))}
            {busy && (
              <div
                role='status'
                className='flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-3 text-xs text-muted-foreground'
              >
                <Sparkles className='size-4 text-primary' aria-hidden='true' />
                <span>در حال بررسی درخواست شما…</span>
                <span
                  className='loading-dots mr-auto flex gap-1 text-primary'
                  aria-hidden='true'
                >
                  <span>●</span>
                  <span>●</span>
                  <span>●</span>
                </span>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className='shrink-0 border-t border-border bg-card px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]'>
            <form
              onSubmit={submit}
              className='flex items-end gap-2 rounded-2xl border border-border bg-background p-2 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10'
            >
              <label htmlFor='shopping-chat-message' className='sr-only'>
                پیام شما
              </label>
              <textarea
                ref={input}
                id='shopping-chat-message'
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                maxLength={CHAT_MESSAGE_LIMIT}
                rows={2}
                placeholder='چه محصولی با چه بودجه‌ای می‌خواهید؟'
                className='min-w-0 flex-1 resize-none bg-transparent px-1 py-1 text-right text-sm leading-6 outline-none placeholder:text-muted-foreground/80'
              />
              <button
                type='submit'
                disabled={busy || !draft.trim() || !ready}
                aria-label='ارسال پیام'
                className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none'
              >
                <Send className='size-4 rotate-180' aria-hidden='true' />
              </button>
            </form>
            <nav
              aria-label='لینک‌های مشاور خرید'
              className='mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground'
            >
              <Link
                href='/products'
                onClick={() => setOpen(false)}
                className='flex items-center gap-1 rounded px-1 py-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                <Package className='size-3' aria-hidden='true' />
                همه محصولات
              </Link>
              <Link
                href='/support'
                onClick={() => setOpen(false)}
                className='flex items-center gap-1 rounded px-1 py-1 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                <Headphones className='size-3' aria-hidden='true' />
                پرسش‌های متداول و پشتیبانی
              </Link>
            </nav>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
