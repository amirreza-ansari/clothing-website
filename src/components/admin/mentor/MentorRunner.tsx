"use client";
import { useEffect, useRef } from "react";
import { driver, type Driver, type PopoverDOM } from "driver.js";
import "driver.js/dist/driver.css";
import "./mentor.css";
import { mentorLessons } from "@/lib/mentor/lessons";
import { acceptsSuccess, prerequisiteLesson } from "@/lib/mentor/engine";
import { MENTOR_PREPARE, MENTOR_READY, MENTOR_SUCCESS } from "@/lib/mentor/events";
import type { ActiveMentor } from "./MentorProvider";

type Props = {
  active: ActiveMentor; pathname: string;
  update: (state: ActiveMentor) => void; complete: (state: ActiveMentor) => void;
  stop: (message?: string) => void; navigate: (path: string) => boolean;
  start: (id: string, resume?: boolean) => void;
};
function visible(element: HTMLElement) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden" &&
    !element.closest('[hidden], [aria-hidden="true"]');
}
function validate(element: HTMLElement, report = false): boolean {
  if (element.dataset.mentorValid === "false" || element.querySelector('[data-mentor-valid="false"]')) return false;
  const fields = element.matches("input,select,textarea") ? [element] : [...element.querySelectorAll<HTMLElement>("input,select,textarea")];
  return fields.every((field) => !visible(field) || !("checkValidity" in field) ||
    (report ? (field as HTMLInputElement).reportValidity() : (field as HTMLInputElement).checkValidity()));
}
function button(text: string, action: () => void) {
  const element = document.createElement("button");
  element.type = "button"; element.textContent = text;
  element.addEventListener("click", action);
  return element;
}
export default function MentorRunner({ active, pathname, update, complete, stop, navigate, start }: Props) {
  const navigation = useRef({ expected: "", reached: false });
  useEffect(() => {
    const lesson = mentorLessons.find((item) => item.id === active.lessonId)!;
    const step = lesson.steps[active.index];
    const expected = step.route ?? active.expectedPath;
    if (navigation.current.expected !== expected) navigation.current = { expected, reached: false };
    if (location.pathname === expected) navigation.current.reached = true;
    else if (navigation.current.reached) {
      stop("مسیر صفحه تغییر کرده است؛ آموزش متوقف شد و می‌توانید بعداً ادامه دهید.");
      return;
    }
    let disposed = false;
    let finished = false;
    let instance: Driver | undefined;
    let target: HTMLElement | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let resize: ResizeObserver | undefined;
    let frame = 0;
    let shown = false;
    let timedOut = false;
    let prepared = false;
    const selectionButtons: HTMLElement[] = [];
    const cleanupView = () => { instance?.destroy(); instance = undefined; resize?.disconnect(); };
    const advance = (reviewed = false, recordKey = active.recordKey, nextPath = expected) => {
      if (finished || disposed) return;
      const next = { ...active, index: active.index + 1, reviewed: active.reviewed || reviewed, recordKey, expectedPath: nextPath };
      const following = lesson.steps[next.index];
      if (following?.route && following.route !== location.pathname) {
        if (!navigate(following.route)) return;
        next.expectedPath = following.route;
      }
      finished = true;
      cleanupView();
      if (next.index >= lesson.steps.length) complete({ ...next, index: active.index });
      else update(next);
    };
    const previous = () => {
      if (active.index === 0) return;
      const index = active.index - 1;
      const previousStep = lesson.steps[index];
      const path = previousStep.kind === "select" ? (previousStep.route ?? lesson.route) : (previousStep.route ?? expected);
      if (!navigate(path)) return;
      update({ ...active, index, expectedPath: path, recordKey: previousStep.kind === "select" ? undefined : active.recordKey });
    };
    const baseButtons = (popover: PopoverDOM) => {
      popover.wrapper.dir = "rtl";
      popover.wrapper.lang = "fa";
      popover.wrapper.setAttribute("aria-modal", "false");
      popover.wrapper.dataset.mentorStep = step.id;
      popover.title.textContent = step.title;
      popover.description.textContent = step.description;
      popover.description.style.display = "block";
      popover.closeButton.setAttribute("aria-label", "خروج از آموزش");
      popover.footer.hidden = false;
      popover.footer.style.display = "flex";
      popover.footer.replaceChildren();
      const count = document.createElement("p"); count.className = "mentor-progress";
      count.textContent = `گام ${(active.index + 1).toLocaleString("fa-IR")} از ${lesson.steps.length.toLocaleString("fa-IR")}`;
      popover.footer.append(count);
      const actions = document.createElement("div"); actions.className = "mentor-actions";
      if (active.index > 0) actions.append(button("قبلی", previous));
      actions.append(button("توقف آموزش", () => stop()), button("خروج", () => stop()));
      popover.footer.append(actions);
      return actions;
    };
    const makeDriver = (render: (popover: PopoverDOM) => void) => driver({
      animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      smoothScroll: false, allowScroll: true, allowKeyboardControl: false, overlayClickBehavior: () => stop(),
      popoverClass: "admin-mentor-popover", overlayOpacity: 0.35, stagePadding: 6,
      onCloseClick: () => stop(), onPopoverRender: render,
    });
    const missing = () => {
      if (disposed || finished || shown || timedOut) return;
      timedOut = true;
      cleanupView();
      instance = makeDriver((popover) => {
        const actions = baseButtons(popover);
        popover.description.textContent = "این بخش هنوز آماده نیست یا مورد مناسبی وجود ندارد. فیلترها و وضعیت مورد را بررسی کنید؛ در صورت نیاز ابتدا داده لازم را بسازید. هیچ مرحله‌ای خودکار رد نشده است.";
        actions.prepend(button("تلاش دوباره", () => update({ ...active, run: active.run + 1 })));
        const index = lesson.steps.findIndex((item) => item.kind === "select");
        if (active.recordKey && index >= 0) actions.append(button("انتخاب مورد دیگر", () => {
          const path = lesson.steps[index].route ?? lesson.route;
          if (navigate(path)) update({ ...active, index, recordKey: undefined, expectedPath: path });
        }));
        const prerequisite = prerequisiteLesson(lesson, step);
        if (prerequisite) actions.append(button("آموزش پیش‌نیاز", () => start(prerequisite)));
      });
      instance.highlight({ popover: { title: step.title, description: "", showButtons: ["close"] } });
    };
    const appDialog = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"], [role="alertdialog"], dialog[open]')]
      .find((element) => !element.classList.contains("driver-popover") && visible(element));
    const show = () => {
      if (disposed || finished || timedOut || location.pathname !== expected) return;
      // Portaled editors own focus while open. Recreate the guide after they close.
      if (appDialog()) { if (shown) { shown = false; cleanupView(); } return; }
      if (shown) {
        if (target?.isConnected && visible(target)) return;
        shown = false; cleanupView();
        timer = setTimeout(missing, 10000);
      }
      if (!prepared) {
        if (step.prepare && "tab" in step.prepare) {
          const tab = document.getElementById(`tab-${step.prepare.tab}`);
          if (!tab) return;
          if (tab.getAttribute("aria-selected") !== "true") {
            window.dispatchEvent(new CustomEvent(MENTOR_PREPARE, { detail: { tab: step.prepare.tab } }));
            return; // Wait for committed tab state, including hydration readiness.
          }
        }
        if (step.prepare && "details" in step.prepare) {
          const details = document.querySelector<HTMLDetailsElement>(step.prepare.details);
          if (!details) return;
          details.open = true;
        }
        prepared = true;
      }
      let root: ParentNode = document;
      if (step.record) {
        const record = [...document.querySelectorAll<HTMLElement>("[data-mentor-record]")]
          .find((element) => element.dataset.mentorRecord === active.recordKey && visible(element));
        if (!record) return;
        root = record;
        // Opening an editor is safe; no save, upload, or mutation is dispatched.
        if (record instanceof HTMLDetailsElement) record.open = true;
        const control = record.matches(step.target) ? record : record.querySelector(step.target);
        let ancestor = control?.parentElement;
        while (ancestor && record.contains(ancestor)) {
          if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
          ancestor = ancestor.parentElement;
        }
      }
      const candidates = root instanceof HTMLElement && root.matches(step.target) ? [root] : [...root.querySelectorAll<HTMLElement>(step.target)];
      target = candidates.find(visible);
      if (!target || target.dataset.mentorAvailable === "false") return;
      const records = [...target.querySelectorAll<HTMLElement>("[data-mentor-record]")].filter(visible);
      if (step.kind === "select" && !records.length) return;
      shown = true;
      if (timer) clearTimeout(timer);
      if (step.kind === "select") {
        for (const record of records) {
          if (record instanceof HTMLDetailsElement || record.querySelector('[data-mentor-select]') || lesson.section === "products" || lesson.id === "blog-edit") continue;
          const select = button("انتخاب برای آموزش", () => advance(false, record.dataset.mentorRecord));
          select.dataset.mentorSelect = "true"; select.className = "admin-secondary mb-3";
          record.prepend(select); selectionButtons.push(select);
        }
      }
      target.scrollIntoView({ block: "center", behavior: "instant" });
      instance = makeDriver((popover) => {
        const actions = baseButtons(popover);
        const hint = document.createElement("p"); hint.setAttribute("role", "status"); hint.className = "mentor-hint";
        popover.description.after(hint);
        if (step.kind === "select") hint.textContent = "برای ادامه، مورد دلخواهتان را در صفحه انتخاب کنید.";
        else if (step.kind === "save") {
          hint.textContent = "پس از انجام موفق عملیات، آموزش ادامه پیدا می‌کند. خطاهای فرم را پیش از تلاش دوباره برطرف کنید.";
          actions.prepend(button("آموزش بدون اعمال تغییر", () => advance(true)));
        } else {
          actions.prepend(button(active.index === lesson.steps.length - 1 ? "پایان آموزش" : "بعدی", () => {
            if (step.kind === "fields" && target && !validate(target, true)) {
              hint.textContent = "فیلدهای لازم را کامل کنید و خطاهای فرم را برطرف کنید. سپس دوباره «بعدی» را بزنید.";
              return;
            }
            advance();
          }));
          if (step.kind === "fields") actions.append(button("آموزش بدون اعمال تغییر", () => advance(true)));
        }
        if (step.prerequisite) actions.append(button("آموزش پیش‌نیاز", () => start(step.prerequisite!)));
        popover.wrapper.setAttribute("tabindex", "-1");
      });
      instance.highlight({ element: target, popover: { title: step.title, description: step.description, side: "bottom", align: "start", showButtons: ["close"] } });
      resize = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => instance?.refresh());
      });
      resize.observe(target);
    };
    const choose = (event: MouseEvent) => {
      if (step.kind !== "select" || finished || disposed || event.defaultPrevented) return;
      const element = event.target instanceof Element ? event.target : null;
      const record = element?.closest<HTMLElement>("[data-mentor-record]");
      if (!record || !target?.contains(record)) return;
      const link = element?.closest<HTMLAnchorElement>("a[href]");
      if (link?.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const href = link ? new URL(link.href) : undefined;
      if (href && (href.origin !== location.origin || !href.pathname.startsWith(`/admin/${lesson.section}/`))) return;
      if ((lesson.section === "products" || lesson.id === "blog-edit") && !href) return;
      // Selection never invokes a row's mutation control or toggles an editor closed.
      event.preventDefault(); event.stopPropagation();
      if (href && !navigate(href.pathname)) return;
      if (record instanceof HTMLDetailsElement) record.open = true;
      advance(false, record.dataset.mentorRecord, href?.pathname ?? expected);
    };
    const success = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; element: HTMLElement | null }>).detail;
      const belongs = !!target && !!detail.element &&
        (target === detail.element || target.contains(detail.element) || detail.element.contains(target));
      if (acceptsSuccess(step, detail.id, belongs)) advance();
    };
    const fieldChange = (event: Event) => {
      if (step.kind !== "fields" || !target || !(event.target instanceof Node) || !target.contains(event.target)) return;
      // A committed change/blur (never each keystroke) observes React's updated validity.
      requestAnimationFrame(() => { if (!disposed && target && validate(target)) advance(); });
    };
    const keyboard = (event: KeyboardEvent) => {
      if (appDialog()) return;
      if (event.key === "Escape") { event.preventDefault(); stop(); }
      if (event.key !== "Tab" || !instance) return;
      // Include numeric/date/file inputs omitted by Driver's default focus selector.
      const popover = document.querySelector<HTMLElement>(".admin-mentor-popover");
      const roots = [target, popover].filter((element): element is HTMLElement => !!element);
      const selector = 'a[href],button,input:not([type="hidden"]),select,textarea,[tabindex="0"],[contenteditable="true"],summary';
      const controls = roots.flatMap((root) => [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll<HTMLElement>(selector)])
        .filter((element) => visible(element) && !element.matches(":disabled"));
      if (!controls.length) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const index = controls.indexOf(document.activeElement as HTMLElement);
      controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
    };
    const routeClick = (event: MouseEvent) => {
      if (finished || event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (link && link.target !== "_blank" && new URL(link.href).pathname !== expected) stop();
    };
    const observer = new MutationObserver(show);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["hidden", "open", "aria-hidden", "data-mentor-valid", "data-mentor-available"] });
    timer = setTimeout(() => {
      if (location.pathname !== expected) stop("مسیر صفحه تغییر کرده است؛ آموزش را از راهنمای این بخش ادامه دهید.");
      else missing();
    }, 10000);
    show();
    document.addEventListener("click", choose, true);
    document.addEventListener("click", routeClick);
    document.addEventListener("change", fieldChange);
    window.addEventListener(MENTOR_SUCCESS, success);
    window.addEventListener(MENTOR_READY, show);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      disposed = true; if (timer) clearTimeout(timer); cancelAnimationFrame(frame);
      observer.disconnect(); cleanupView(); selectionButtons.forEach((element) => element.remove());
      document.removeEventListener("click", choose, true);
      document.removeEventListener("click", routeClick);
      document.removeEventListener("change", fieldChange);
      window.removeEventListener(MENTOR_SUCCESS, success);
      window.removeEventListener(MENTOR_READY, show);
      document.removeEventListener("keydown", keyboard, true);
    };
  }, [active, pathname, update, complete, stop, navigate, start]);
  return null;
}
