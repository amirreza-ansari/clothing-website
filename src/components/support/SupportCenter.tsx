"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, FileText, Image as ImageIcon, LoaderCircle, MessageCircle, Paperclip, RefreshCw, Send, Smile, Trash2, X } from "lucide-react";
import type { SupportMessageDTO, SupportOrderOption, SupportThreadDTO } from "@/types/support";
import { formatNumber, formatToman } from "@/lib/format";
import { cn } from "@/lib/utils";

type Mode = "customer" | "admin";

const categoryLabels: Record<string, string> = { order: "سفارش", payment: "پرداخت", product: "محصول", technical: "فنی", other: "سایر" };
const statusLabels: Record<string, string> = { open: "باز", pending: "در انتظار پاسخ", closed: "بسته" };
const priorityLabels: Record<string, string> = { low: "کم", normal: "عادی", high: "مهم" };
const emojis = ["😀", "🙂", "👍", "❤️", "🙏", "🎉", "😍", "😔", "🔥", "✅"];

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" }).format(new Date(value));
}

function fileSize(size: number) {
  return size < 1024 * 1024 ? `${formatNumber(Math.max(1, Math.round(size / 1024)))} کیلوبایت` : `${formatNumber(Math.round(size / 1024 / 1024))} مگابایت`;
}

function ErrorNotice({ message, onClose }: { message: string; onClose: () => void }) {
  return <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs leading-6 text-destructive"><span className="flex-1">{message}</span><button type="button" onClick={onClose} aria-label="بستن پیام خطا"><X className="size-4" /></button></div>;
}

function AttachmentPreview({ attachment }: { attachment: SupportMessageDTO["attachments"][number] }) {
  const isImage = attachment.contentType.startsWith("image/");
  if (isImage) {
    // eslint-disable-next-line @next/next/no-img-element
    const image = <img src={attachment.url} alt={attachment.name} className="max-h-64 w-full object-contain" loading="lazy" />;
    return <a href={attachment.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-border/70 bg-background">{image}<span className="block truncate px-2 py-1.5 text-[11px]">{attachment.name}</span></a>;
  }
  return <a href={attachment.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-border/70 bg-background p-3 text-xs hover:border-primary/50"><FileText className="size-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate">{attachment.name}</span><span className="text-[10px] text-muted-foreground">{fileSize(attachment.size)}</span></a>;
}

export default function SupportCenter({ mode, initialThreads, initialOrders = [], initialThreadId }: { mode: Mode; initialThreads: SupportThreadDTO[]; initialOrders?: SupportOrderOption[]; initialThreadId?: string }) {
  const [threads, setThreads] = useState(initialThreads);
  const [orders, setOrders] = useState(initialOrders);
  const initialThread = initialThreads.find((thread) => thread.id === initialThreadId) ?? initialThreads[0];
  const [selectedId, setSelectedId] = useState<string | null>(initialThread?.id ?? null);
  const [messages, setMessages] = useState<SupportMessageDTO[]>([]);
  const [selectedThread, setSelectedThread] = useState<SupportThreadDTO | null>(initialThread ?? null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [orderId, setOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("other");
  const [priority, setPriority] = useState("normal");
  const [showNew, setShowNew] = useState(mode === "customer" && !initialThreads.length);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleThreads = useMemo(() => threads.filter((thread) => !search || `${thread.subject} ${thread.customerName} ${thread.customerMobile} ${thread.lastMessagePreview}`.toLowerCase().includes(search.toLowerCase())), [threads, search]);

  const refreshThreads = useCallback(async () => {
    const endpoint = mode === "admin" ? `/api/admin/support/threads?status=${encodeURIComponent(statusFilter)}&q=${encodeURIComponent(search)}` : "/api/support/threads";
    const response = await fetch(endpoint, { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json() as { threads: SupportThreadDTO[]; orders?: SupportOrderOption[] };
    setThreads(data.threads);
    if (data.orders) setOrders(data.orders);
    setSelectedThread((current) => data.threads.find((thread) => thread.id === current?.id) ?? current);
  }, [mode, search, statusFilter]);

  const openThread = useCallback(async (id: string) => {
    setSelectedId(id); setShowNew(false); setLoadingMessages(true); setError("");
    try {
      const response = await fetch(mode === "admin" ? `/api/admin/support/threads/${id}` : `/api/support/threads/${id}`, { cache: "no-store" });
      const data = await response.json() as { thread?: SupportThreadDTO; messages?: SupportMessageDTO[]; orders?: SupportOrderOption[]; error?: string };
      if (!response.ok || !data.thread) throw new Error(data.error || "بارگذاری گفت‌وگو ممکن نشد.");
      setSelectedThread(data.thread); setMessages(data.messages ?? []); if (data.orders) setOrders(data.orders); await refreshThreads();
    } catch (err) { setError(err instanceof Error ? err.message : "بارگذاری گفت‌وگو ممکن نشد."); }
    finally { setLoadingMessages(false); }
  }, [mode, refreshThreads]);

  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setTimeout(() => { void openThread(selectedId); }, 0);
    return () => window.clearTimeout(timer);
  }, [openThread, selectedId]);
  useEffect(() => {
    const interval = window.setInterval(() => { void refreshThreads(); if (selectedId) void openThread(selectedId); }, 10000);
    return () => window.clearInterval(interval);
  }, [openThread, refreshThreads, selectedId]);

  function appendEmoji(emoji: string) { setBody((current) => `${current}${emoji}`); }

  async function submitMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId && mode === "admin") return;
    if (!body.trim() && !files.length && !orderId) { setError("متن پیام، فایل یا سفارش مرتبط را اضافه کنید."); return; }
    setSending(true); setError("");
    const data = new FormData(); data.set("body", body.trim()); if (orderId) data.set("orderId", orderId); files.forEach((file) => data.append("files", file));
    try {
      const endpoint = selectedId ? (mode === "admin" ? `/api/admin/support/threads/${selectedId}` : `/api/support/threads/${selectedId}`) : "/api/support/threads";
      if (!selectedId && mode === "customer") { data.set("subject", subject.trim()); data.set("category", category); data.set("priority", priority); }
      const response = await fetch(endpoint, { method: "POST", body: data });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "ارسال پیام ممکن نشد.");
      setBody(""); setFiles([]); setOrderId(""); setSubject(""); setShowNew(false);
      const nextId = selectedId ?? result.id;
      await refreshThreads();
      if (nextId) { setSelectedId(nextId); await openThread(nextId); }
    } catch (err) { setError(err instanceof Error ? err.message : "ارسال پیام ممکن نشد."); }
    finally { setSending(false); }
  }

  async function changeStatus(action: "close" | "reopen") {
    if (!selectedId) return;
    setSending(true); setError("");
    try { const response = await fetch(`/api/admin/support/threads/${selectedId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }); const result = await response.json() as { error?: string }; if (!response.ok) throw new Error(result.error || "تغییر وضعیت ممکن نشد."); await refreshThreads(); await openThread(selectedId); }
    catch (err) { setError(err instanceof Error ? err.message : "تغییر وضعیت ممکن نشد."); }
    finally { setSending(false); }
  }

  async function deleteMessage(messageId: string) {
    if (!selectedId || !window.confirm("این پیام و فایل‌های آن از پایگاه داده و فضای ذخیره‌سازی حذف شود؟")) return;
    setSending(true); setError("");
    try { const response = await fetch(`/api/admin/support/threads/${selectedId}?messageId=${encodeURIComponent(messageId)}`, { method: "DELETE" }); const result = await response.json() as { error?: string }; if (!response.ok) throw new Error(result.error || "حذف پیام ممکن نشد."); await openThread(selectedId); }
    catch (err) { setError(err instanceof Error ? err.message : "حذف پیام ممکن نشد."); }
    finally { setSending(false); }
  }

  const active = selectedThread;
  return <div className={cn("space-y-5", mode === "admin" && "admin-support") }>
    <div className="rounded-2xl border border-orange-300/60 bg-orange-500/10 p-4 text-sm leading-7 text-orange-900 dark:text-orange-200"><strong>یادآوری امنیتی:</strong> رمز عبور، کد یک‌بارمصرف، اطلاعات کارت بانکی و سایر اطلاعات حساس را در پیام ارسال نکنید. پشتیبانی هرگز این اطلاعات را درخواست نمی‌کند.</div>
    {error && <ErrorNotice message={error} onClose={() => setError("")} />}
    <div className="grid min-h-[640px] overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="border-b border-border lg:border-b-0 lg:border-l">
        <div className="border-b border-border p-4">
          {mode === "admin" ? <><div className="flex gap-2"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی مشتری یا تیکت…" aria-label="جستجوی تیکت" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs" /><button type="button" onClick={() => void refreshThreads()} className="rounded-xl border border-border p-2" aria-label="به‌روزرسانی"><RefreshCw className="size-4" /></button></div><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"><option value="">همه تیکت‌ها</option><option value="open">باز</option><option value="pending">در انتظار پاسخ</option><option value="closed">بسته</option></select></> : <button type="button" onClick={() => { setShowNew(true); setSelectedId(null); setSelectedThread(null); setMessages([]); }} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white"><MessageCircle className="size-4" />تیکت جدید</button>}
        </div>
        <div className="max-h-[520px] overflow-y-auto p-2">
          {!visibleThreads.length ? <p className="p-6 text-center text-xs leading-7 text-muted-foreground">{mode === "admin" ? "تیکتی با این مشخصات پیدا نشد." : "هنوز تیکتی ثبت نکرده‌اید."}</p> : visibleThreads.map((thread) => <button type="button" key={thread.id} onClick={() => void openThread(thread.id)} className={cn("w-full rounded-xl p-3 text-right transition-colors hover:bg-muted", active?.id === thread.id && "bg-primary/10")}><div className="flex items-start gap-2"><span className={cn("mt-1 size-2 shrink-0 rounded-full", thread.status === "closed" ? "bg-muted-foreground" : thread.unreadForAdmin && mode === "admin" ? "bg-orange-500" : "bg-emerald-500")} /><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><strong className="truncate text-xs">{thread.subject}</strong>{(mode === "admin" ? thread.unreadForAdmin : thread.unreadForUser) > 0 && <b className="rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] text-white">{formatNumber(mode === "admin" ? thread.unreadForAdmin : thread.unreadForUser)}</b>}</span>{mode === "admin" && <span className="mt-1 block truncate text-[11px] text-primary">{thread.customerName} · <bdi>{thread.customerMobile}</bdi></span>}<span className="mt-1 block truncate text-[11px] text-muted-foreground">{thread.lastMessagePreview || "بدون متن"}</span><span className="mt-1 block text-[10px] text-muted-foreground">{statusLabels[thread.status]} · {dateLabel(thread.lastMessageAt)}</span></span></div></button>)}
        </div>
      </aside>
      <section className="flex min-h-[640px] min-w-0 flex-col">
        {showNew && mode === "customer" ? <div className="flex-1 p-5 sm:p-7"><h2 className="text-xl font-black">تیکت جدید</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">موضوع را کوتاه و روشن بنویسید تا پاسخ دقیق‌تری دریافت کنید.</p><form onSubmit={submitMessage} className="mt-6 space-y-4"><label className="block text-xs font-bold">موضوع<input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} required className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm" /></label><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs font-bold">دسته‌بندی<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">{Object.entries(categoryLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="block text-xs font-bold">اولویت<select value={priority} onChange={(event) => setPriority(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">{Object.entries(priorityLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></div><OrderPicker orders={orders} value={orderId} onChange={setOrderId} /><Composer body={body} setBody={setBody} files={files} setFiles={setFiles} fileRef={fileRef} appendEmoji={appendEmoji} sending={sending} /></form></div> : !active ? <div className="flex flex-1 flex-col items-center justify-center p-6 text-center"><MessageCircle className="size-12 text-primary/50" /><h2 className="mt-4 font-bold">گفت‌وگویی انتخاب نشده است</h2><p className="mt-2 max-w-sm text-sm leading-7 text-muted-foreground">از فهرست یک تیکت را انتخاب کنید یا برای شروع ارتباط، تیکت جدید بسازید.</p></div> : <><header className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:p-5"><div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessageCircle className="size-5" /></div><div className="min-w-0 flex-1"><h2 className="truncate font-black">{active.subject}</h2><p className="mt-1 text-xs text-muted-foreground">{mode === "admin" ? <>{active.customerName} · <bdi>{active.customerMobile}</bdi></> : `${categoryLabels[active.category]} · ${statusLabels[active.status]}`}</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{statusLabels[active.status]}</span>{mode === "admin" && (active.status === "closed" ? <button type="button" onClick={() => void changeStatus("reopen")} disabled={sending} className="rounded-xl border border-border px-3 py-2 text-xs">بازگشایی</button> : <button type="button" onClick={() => void changeStatus("close")} disabled={sending} className="flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs"><Archive className="size-3.5" />بستن تیکت</button>)}</header><div className="flex-1 space-y-4 overflow-y-auto bg-background/50 p-4 sm:p-6">{loadingMessages ? <div className="flex items-center justify-center py-20 text-muted-foreground"><LoaderCircle className="size-5 animate-spin" /></div> : messages.length ? messages.map((message) => { const own = message.senderType === (mode === "customer" ? "user" : "admin"); const order = orders.find((item) => item.id === message.orderId); return <article key={message.id} className={cn("group flex max-w-[94%] flex-col gap-1 sm:max-w-[78%]", own ? "mr-auto items-end" : "ml-0 items-start")}><div className={cn("rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm", own ? "rounded-bl-md bg-primary text-white" : "rounded-br-md border border-border bg-card")}><div className="mb-1 flex items-center gap-2 text-[10px] opacity-75"><span>{message.senderLabel}</span><time dateTime={message.createdAt}>{dateLabel(message.createdAt)}</time></div>{message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}{order && <div className={cn("mt-3 rounded-xl border p-3 text-xs", own ? "border-white/30 bg-white/10" : "border-primary/20 bg-primary/5")}><strong>{order.label}</strong><span className="mr-2 opacity-80">{formatToman(order.totalAmount)}</span><p className="mt-1 line-clamp-2 opacity-80">{order.items.join("، ")}</p></div>}{message.attachments.length > 0 && <div className="mt-3 grid gap-2 sm:grid-cols-2">{message.attachments.map((attachment) => <AttachmentPreview key={attachment.key} attachment={attachment} />)}</div>}</div>{mode === "admin" && <button type="button" onClick={() => void deleteMessage(message.id)} disabled={sending} className="flex items-center gap-1 text-[10px] text-destructive sm:invisible sm:group-hover:visible focus:visible"><Trash2 className="size-3" />حذف پیام</button>}</article>; }) : <p className="py-20 text-center text-sm text-muted-foreground">هنوز پیامی در این تیکت نیست.</p>}</div><form onSubmit={submitMessage} className="border-t border-border bg-card p-3 sm:p-4"><div className="mb-2 flex items-center gap-2"><OrderPicker orders={orders} value={orderId} onChange={setOrderId} compact />{orderId && <button type="button" onClick={() => setOrderId("")} className="rounded-lg p-2 text-muted-foreground" aria-label="حذف سفارش مرتبط"><X className="size-4" /></button>}</div><Composer body={body} setBody={setBody} files={files} setFiles={setFiles} fileRef={fileRef} appendEmoji={appendEmoji} sending={sending} /></form></>}
      </section>
    </div>
  </div>;
}

function OrderPicker({ orders, value, onChange, compact = false }: { orders: SupportOrderOption[]; value: string; onChange: (value: string) => void; compact?: boolean }) {
  if (!orders.length) return null;
  return <label className={cn("block text-xs font-bold", compact && "flex min-w-0 flex-1 items-center gap-2 font-normal text-muted-foreground")}><span className={compact ? "shrink-0" : ""}>سفارش مرتبط</span><select value={value} onChange={(event) => onChange(event.target.value)} className={cn("rounded-xl border border-border bg-background px-3 py-3 text-sm", compact ? "min-w-0 flex-1 py-2 text-xs" : "mt-2 w-full")}><option value="">بدون سفارش مشخص</option>{orders.map((order) => <option key={order.id} value={order.id}>{order.label} · {formatToman(order.totalAmount)}</option>)}</select></label>;
}

function Composer({ body, setBody, files, setFiles, fileRef, appendEmoji, sending }: { body: string; setBody: (value: string) => void; files: File[]; setFiles: (value: File[]) => void; fileRef: React.RefObject<HTMLInputElement | null>; appendEmoji: (emoji: string) => void; sending: boolean }) {
  return <div className="rounded-2xl border border-border bg-background p-2"><textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={3} placeholder="پیام خود را بنویسید…" className="min-h-24 w-full resize-y border-0 bg-transparent p-2 text-sm outline-none" aria-label="متن پیام" /><div className="flex flex-wrap items-center gap-1 border-t border-border pt-2"><input ref={fileRef} type="file" hidden multiple accept="image/*,.pdf,.txt" onChange={(event) => { const next = Array.from(event.target.files ?? []).slice(0, 5); setFiles(next); event.currentTarget.value = ""; }} /><button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg p-2 text-muted-foreground hover:bg-muted" aria-label="افزودن تصویر یا فایل"><Paperclip className="size-4" /></button><span className="group relative"><button type="button" className="rounded-lg p-2 text-muted-foreground hover:bg-muted" aria-label="افزودن ایموجی"><Smile className="size-4" /></button><span className="invisible absolute bottom-10 right-0 z-10 grid w-48 grid-cols-5 gap-1 rounded-xl border border-border bg-card p-2 opacity-0 shadow-xl transition group-focus-within:visible group-hover:visible group-hover:opacity-100">{emojis.map((emoji) => <button type="button" key={emoji} onClick={() => appendEmoji(emoji)} className="rounded-lg p-2 text-lg hover:bg-muted">{emoji}</button>)}</span></span><span className="mr-auto text-[10px] text-muted-foreground">{formatNumber(body.length)} / ۵۰۰۰ · حداکثر ۵ فایل، ۱۵ مگابایت برای هر فایل</span><button type="submit" disabled={sending} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}ارسال</button></div>{files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{files.map((file, index) => <span key={`${file.name}-${index}`} className="flex max-w-full items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[10px]"><ImageIcon className="size-3" /><span className="max-w-40 truncate">{file.name}</span><button type="button" onClick={() => setFiles(files.filter((_, current) => current !== index))} aria-label={`حذف ${file.name}`}><X className="size-3" /></button></span>)}</div>}</div>;
}
