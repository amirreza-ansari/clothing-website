"use client";

import Image from "next/image";
import { Rotate3d } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { choreograph, openLaptop } from "./choreography";
import { revealCopy } from "./reveals";
import { enableRotation } from "./rotation";
import { openingView } from "./view";
import styles from "./about.module.css";

type Studio = ReturnType<typeof import("./studio").createStudio>;

function animateStage(stage: HTMLElement, compact: boolean, playIntro: boolean) {
  const frame = stage.querySelector<HTMLElement>("[data-frame]")!;
  const aura = stage.querySelector<HTMLElement>("[data-aura]")!;
  const view = { ...openingView };
  const firstView = { ...openingView };
  const pointer = { x: 0, y: 0 };
  const events = new AbortController();
  let studio: Studio | undefined;
  let visible = false;
  let pending = 0;
  let opening = !compact && playIntro;

  function requestDraw() {
    if (!pending && studio && visible && !document.hidden) pending = requestAnimationFrame(draw);
  }
  function draw() {
    pending = 0;
    if (!studio || !visible || document.hidden) return;
    try {
      studio.render(opening ? firstView : view, pointer.x, pointer.y);
      if (!frame.hasAttribute("data-ready")) frame.dataset.ready = "";
    } catch {
      dispose();
    }
  }

  if (!compact) {
    choreograph(stage, frame, aura, view, requestDraw);
  }
  const intro = opening ? openLaptop(firstView, requestDraw).pause() : null;
  if (intro) {
    function finish() {
      opening = false;
      delete frame.dataset.opening;
      intro?.pause();
      requestDraw();
    }
    intro.eventCallback("onComplete", finish);
    window.addEventListener("scroll", finish, { passive: true, once: true, signal: events.signal });
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return () => events.abort();
  if (opening) frame.dataset.opening = "";
  if (!compact) canvas.setAttribute("aria-hidden", "true");

  if (compact) {
    enableRotation(canvas, view, requestDraw, events.signal);
  } else if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const options = { duration: 0.48, ease: "power3.out", onUpdate: requestDraw };
    const tiltX = gsap.quickTo(pointer, "x", options);
    const tiltY = gsap.quickTo(pointer, "y", options);
    frame.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      const rect = frame.getBoundingClientRect();
      tiltX((event.clientX - rect.left) / rect.width * 2 - 1);
      tiltY((event.clientY - rect.top) / rect.height * 2 - 1);
    }, { signal: events.signal });
    frame.addEventListener("pointerleave", () => {
      tiltX(0);
      tiltY(0);
    }, { signal: events.signal });
  }

  const resize = new ResizeObserver(() => {
    studio?.resize(frame.clientWidth, frame.clientHeight, Math.min(window.devicePixelRatio, compact ? 1.4 : 1.8));
    requestDraw();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestDraw();
  });
  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(pending);
    resize.disconnect();
    visibility.disconnect();
    studio?.dispose();
    studio = undefined;
    canvas.remove();
    delete frame.dataset.ready;
    delete frame.dataset.opening;
  }
  document.addEventListener("visibilitychange", requestDraw, { signal: events.signal });
  canvas.addEventListener("webglcontextlost", dispose, { signal: events.signal });
  const image = new window.Image();
  image.src = "/images/about/screen.webp";
  Promise.all([import("./studio"), image.decode()]).then(([{ createStudio }]) => {
    if (events.signal.aborted) return;
    studio = createStudio(context, image, compact);
    frame.append(canvas);
    resize.observe(frame);
    visibility.observe(frame);
    if (opening) intro?.play();
  }).catch(dispose);
  return dispose;
}

export default function AboutVisual() {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const stage = container.current!;
    const main = stage.closest("main")!;
    stage.dataset.mounted = "";
    const header = document.querySelector<HTMLElement>(".shop-masthead");
    const measure = () => stage.parentElement!.style.setProperty("--masthead", `${header?.offsetHeight ?? 0}px`);
    measure();
    const resize = new ResizeObserver(() => {
      measure();
      ScrollTrigger.refresh();
    });
    if (header) resize.observe(header);
    const motion = "(prefers-reduced-motion: no-preference)";
    const compact = "(max-width: 767px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px) and (max-width: 1023px)";
    const media = gsap.matchMedia(main);
    let playIntro = matchMedia(motion).matches && window.scrollY === 0 && !location.hash;
    media.add(motion, () => revealCopy(main, matchMedia(compact).matches, playIntro));
    media.add({ motion, compact }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const cleanup = animateStage(stage, conditions.compact, playIntro);
      playIntro = false;
      return cleanup;
    });
    return () => {
      resize.disconnect();
      media.revert();
      delete stage.dataset.mounted;
    };
  }, []);

  return (
    <div ref={container} className={styles.stage} data-about-stage="">
      <div className={styles.aura} data-aura="" />
      <div className={styles.frame} data-frame="">
        <Image src="/images/about/laptop.webp" alt="" width={1440} height={1200} unoptimized loading="eager" />
      </div>
      <span className={styles.rotateHint}>
        <Rotate3d size={17} aria-hidden="true" />
        برای چرخاندن، به چپ یا راست بکشید
      </span>
    </div>
  );
}
