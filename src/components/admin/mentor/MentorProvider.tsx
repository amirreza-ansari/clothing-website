"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { mentorLessons, mentorSections, sectionForPath } from "@/lib/mentor/lessons";
import { MENTOR_STORAGE_KEY, parseProgress, resumeIndex } from "@/lib/mentor/progress";
import { completionStatus } from "@/lib/mentor/engine";
import { MENTOR_AUTH_REQUIRED, MENTOR_SUCCESS } from "@/lib/mentor/events";
import type { MentorProgress } from "@/lib/mentor/types";
const MentorRunner = dynamic(() => import("./MentorRunner"), { ssr: false });
export type ActiveMentor = { lessonId: string; index: number; reviewed: boolean; recordKey?: string; expectedPath: string; run: number };
type MentorContextValue = {
  progress: MentorProgress; ready: boolean; active: ActiveMentor | null;
  start: (id: string, resume?: boolean) => void;
};
const MentorContext = createContext<MentorContextValue | null>(null);
export function useMentor() {
  const context = useContext(MentorContext);
  if (!context) throw new Error("MentorProvider is required");
  return context;
}
export default function MentorProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [progress, setProgress] = useState<MentorProgress>({ invited: false, lessons: {} });
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<ActiveMentor | null>(null);
  const paused = useRef<ActiveMentor | null>(null);
  const [notice, setNotice] = useState("");
  const dirty = useRef(new Set<HTMLFormElement>());
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(MENTOR_STORAGE_KEY); } catch { /* In-memory fallback. */ }
    // Hydrate browser-only preferences after server rendering.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(parseProgress(raw, mentorLessons));
    setReady(true);
    const change = (e: Event) => {
      const form = (e.target as HTMLElement)?.closest?.("#admin-main form") as HTMLFormElement | null;
      if (form && (form.dataset.mentorForm || form.method.toLowerCase() === "post")) dirty.current.add(form);
    };
    const success = (e: Event) => {
      const element = (e as CustomEvent<{ element: HTMLElement | null }>).detail.element;
      const form = element?.closest("form");
      if (form) dirty.current.delete(form);
    };
    document.addEventListener("input", change, true);
    document.addEventListener("change", change, true);
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest?.('button[type="button"]')) change(e);
    };
    document.addEventListener("click", click, true);
    window.addEventListener(MENTOR_SUCCESS, success);
    return () => {
      document.removeEventListener("input", change, true);
      document.removeEventListener("change", change, true);
      document.removeEventListener("click", click, true);
      window.removeEventListener(MENTOR_SUCCESS, success);
    };
  }, []);
  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(MENTOR_STORAGE_KEY, JSON.stringify(progress)); } catch { /* Keep working in memory. */ }
    }
  }, [progress, ready]);
  const navigate = useCallback((path: string) => {
    if (location.pathname === path) return true;
    if (([...dirty.current].some((form) => form.isConnected && form.dataset.mentorDirty !== "false") || document.querySelector('[data-mentor-dirty="true"]')) && !window.confirm("تغییرات ذخیره نشده‌اند. برای ادامه آموزش از این صفحه خارج می‌شوید؟")) return false;
    dirty.current.clear();
    router.push(path);
    return true;
  }, [router]);
  const persist = useCallback((state: ActiveMentor, status: "paused" | "reviewed" | "practiced" = "paused") => {
    const lesson = mentorLessons.find((l) => l.id === state.lessonId)!;
    setProgress((old) => ({ ...old, invited: true, lessons: { ...old.lessons, [lesson.id]: {
      version: lesson.version, step: lesson.steps[state.index].id, status, reviewed: state.reviewed,
    } } }));
  }, []);
  const stop = useCallback((message = "آموزش متوقف شد؛ می‌توانید از راهنمای این بخش ادامه دهید.") => {
    setActive(null);
    setNotice(message);
    requestAnimationFrame(() => {
      const target = returnFocus.current?.isConnected ? returnFocus.current : document.querySelector<HTMLElement>('[data-mentor="help"]');
      target?.focus();
    });
  }, []);
  useEffect(() => {
    const expired = () => stop("نشست مدیریت پایان یافته است؛ آموزش متوقف شد. پس از ورود دوباره ادامه دهید.");
    window.addEventListener(MENTOR_AUTH_REQUIRED, expired);
    return () => window.removeEventListener(MENTOR_AUTH_REQUIRED, expired);
  }, [stop]);
  const start = useCallback((id: string, resume = false) => {
    const lesson = mentorLessons.find((item) => item.id === id);
    if (!lesson) return;
    const saved = progress.lessons[id];
    const checkpoint = resume && paused.current?.lessonId === id && paused.current.expectedPath === location.pathname ? paused.current : null;
    const index = checkpoint?.index ?? (resume ? resumeIndex(lesson, saved?.step) : 0);
    const destination = checkpoint?.expectedPath ?? lesson.steps[index].route ?? lesson.route;
    if (!navigate(destination)) return;
    returnFocus.current = document.activeElement as HTMLElement;
    const state: ActiveMentor = { lessonId: id, index, recordKey: checkpoint?.recordKey, reviewed: resume ? saved?.reviewed ?? false : false, expectedPath: destination, run: Date.now() };
    paused.current = state;
    setActive(state);
    persist(state);
    setNotice(resume ? "برای ادامه، اطلاعات و مورد انتخابی را دوباره بررسی کنید؛ ورودی‌های ذخیره‌نشده بازیابی نمی‌شوند." : "");
  }, [progress, navigate, persist]);
  const update = useCallback((state: ActiveMentor) => { paused.current = state; setActive(state); persist(state); }, [persist]);
  const complete = useCallback((state: ActiveMentor) => {
    const lesson = mentorLessons.find((l) => l.id === state.lessonId)!;
    const practiced = completionStatus(lesson, state.reviewed) === "practiced";
    paused.current = null;
    persist(state, practiced ? "practiced" : "reviewed");
    stop(practiced ? "آموزش با انجام موفق کار پایان یافت." : "آموزش مرور شد؛ انجام عملی کار ثبت نشده است.");
  }, [persist, stop]);
  const resumable = mentorLessons.find((lesson) => progress.lessons[lesson.id]?.status === "paused");
  return <MentorContext.Provider value={{ progress, ready, active, start }}>
    {ready && !progress.invited && <div className="border-b border-primary/20 bg-primary/5 px-4 py-3 text-sm" dir="rtl" data-mentor="invitation">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-end gap-3 lg:pr-64">
        <span>برای مدیریت فروشگاه، قدم‌به‌قدم همراه شما هستیم.</span>
        <Link className="font-bold text-primary" href="/admin/learn" onClick={() => setProgress((p) => ({ ...p, invited: true }))}>رفتن به مرکز آموزش</Link>
        <button type="button" className="rounded-lg border border-border px-3 py-2" onClick={() => setProgress((p) => ({ ...p, invited: true }))}>بعداً</button>
      </div>
    </div>}
    {ready && !active && resumable && <div dir="rtl" className="border-b border-border bg-card px-4 py-3 text-sm lg:pr-72" data-mentor="resume">
      <span>آموزش ناتمام: {resumable.title} · </span>
      <button type="button" className="font-bold text-primary" onClick={() => start(resumable.id, true)}>ادامه راهنما</button>
      <span className="mr-3 text-xs text-muted-foreground">فقط پیشرفت آموزش نگهداری می‌شود؛ اطلاعات ذخیره‌نشده بازیابی نمی‌شوند.</span>
    </div>}
    <div className={active ? "mentor-layout-active" : undefined}>{children}</div>
    {notice && <div role="status" className="fixed bottom-4 left-4 z-50 max-w-[min(90vw,400px)] rounded-xl border border-border bg-card p-4 text-right text-sm shadow-xl" dir="rtl">
      {notice}<button type="button" aria-label="بستن پیام آموزش" className="mr-3 text-primary" onClick={() => setNotice("")}>بستن</button>
    </div>}
    {active && <MentorRunner active={active} pathname={pathname} update={update} complete={complete} stop={stop} navigate={navigate} start={start} />}
  </MentorContext.Provider>;
}
export function MentorHelp() {
  const pathname = usePathname();
  const { active, ready } = useMentor();
  const section = sectionForPath(pathname);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); container.current?.querySelector<HTMLButtonElement>("button")?.focus(); }
    };
    const outside = (event: MouseEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("click", outside);
    return () => { document.removeEventListener("keydown", close); document.removeEventListener("click", outside); };
  }, [open]);
  return <div className="relative" ref={container}>
    <button type="button" data-mentor="help" disabled={!ready || !!active} aria-expanded={open} onClick={() => setOpen(!open)} className="admin-secondary text-xs">
      <GraduationCap className="size-4" /><span>راهنمای این بخش</span>
    </button>
    {open && <div className="absolute left-0 top-full z-50 mt-2 max-h-[70dvh] w-[min(85vw,360px)] overflow-auto rounded-2xl border border-border bg-card p-4 shadow-xl" dir="rtl">
      <div className="mb-3 flex items-center justify-between"><b className="text-sm">آموزش‌های این بخش</b><button type="button" onClick={() => setOpen(false)} aria-label="بستن فهرست آموزش">بستن</button></div>
      <LessonCards section={section} compact onStart={() => setOpen(false)} />
      <Link href="/admin/learn" className="mt-4 block text-sm font-bold text-primary" onClick={() => setOpen(false)}>همه آموزش‌ها در مرکز آموزش ←</Link>
    </div>}
  </div>;
}
export function LessonCards({ section, compact = false, onStart }: { section?: string; compact?: boolean; onStart?: () => void }) {
  const { progress, ready, start, active } = useMentor();
  return <div className={compact ? "space-y-3" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3"}>
    {mentorLessons.filter((l) => !section || l.section === section).map((l) => {
      const saved = progress.lessons[l.id];
      return <article key={l.id} className="rounded-xl border border-border bg-card p-4" data-mentor-lesson={l.id}>
        <h3 className="text-sm font-bold">{l.title}</h3>
        {!compact && <p className="mt-2 text-sm leading-7 text-muted-foreground">{l.description}</p>}
        <p className="mt-2 text-xs text-muted-foreground">{l.steps.length.toLocaleString("fa-IR")} گام · {saved ? { paused: "در حال یادگیری", reviewed: "مرور شده", practiced: "تمرین شده" }[saved.status] : "شروع نشده"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!ready || !!active} className="admin-button text-xs" onClick={() => { start(l.id, saved?.status === "paused"); onStart?.(); }}>{saved?.status === "paused" ? "ادامه آموزش" : saved ? "مرور دوباره" : "شروع آموزش"}</button>
          {saved && <button type="button" disabled={!!active} className="admin-secondary text-xs" onClick={() => { start(l.id); onStart?.(); }}>از ابتدا</button>}
        </div>
      </article>;
    })}
  </div>;
}
export function LearningCenter() {
  return <div className="space-y-8">
    <div><h1 className="text-2xl font-bold" data-mentor="page-heading">مرکز آموزش مدیریت فروشگاه</h1><p className="mt-3 text-sm leading-7 text-muted-foreground">یک کار را انتخاب کنید؛ راهنما در خود پنل همراه شماست. ثبت و انتشار همیشه با انتخاب شما انجام می‌شود. پیشرفت فقط در این مرورگر نگهداری می‌شود.</p></div>
    {mentorSections.map(([id, label]) => <section key={id}><h2 className="mb-4 text-lg font-bold">{label}</h2><LessonCards section={id} /></section>)}
  </div>;
}
