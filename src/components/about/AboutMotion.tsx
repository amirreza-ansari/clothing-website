"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Progressive enhancement: server HTML is visible before (and without) JS. */
export default function AboutMotion({ children, className }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let cleanup = () => {};
    const setup = () => {
      cleanup();
      if (preference.matches || !("IntersectionObserver" in window) || !("animate" in Element.prototype)) return;
      const animations = new Set<Animation>();
      const play = (target: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
        const animation = target.animate(frames, options);
        animations.add(animation);
        animation.onfinish = () => animations.delete(animation);
      };
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          if (target.hasAttribute("data-about-circuit")) {
            play(target, [{ strokeDashoffset: "1", opacity: 0 }, { strokeDashoffset: "0", opacity: 1 }], { duration: 1800, easing: "ease-out" });
          } else {
            play(target, [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "translateY(0)" }], {
              duration: 650, delay: Number(target.dataset.aboutReveal || 0) * 85,
              easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards",
            });
          }
          observer.unobserve(target);
        });
      }, { threshold: 0.12 });
      element.querySelectorAll("[data-about-reveal], [data-about-circuit]").forEach(target => observer.observe(target));
      const scenes = [...element.querySelectorAll<HTMLElement>("[data-about-tilt]")];
      let frame = 0;
      const reset = () => {
        cancelAnimationFrame(frame);
        scenes.forEach(scene => { scene.style.removeProperty("transform"); });
      };
      const move = (event: PointerEvent) => {
        if (!pointer.matches || event.pointerType !== "mouse") return;
        const scene = event.currentTarget as HTMLElement;
        const rect = scene.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          scene.style.transform = `perspective(1000px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg)`;
        });
      };
      scenes.forEach(scene => {
        scene.addEventListener("pointermove", move);
        scene.addEventListener("pointerleave", reset);
      });
      pointer.addEventListener("change", reset);
      cleanup = () => {
        observer.disconnect();
        animations.forEach(animation => animation.cancel());
        scenes.forEach(scene => {
          scene.removeEventListener("pointermove", move);
          scene.removeEventListener("pointerleave", reset);
        });
        pointer.removeEventListener("change", reset);
        reset();
      };
    };
    setup();
    preference.addEventListener("change", setup);
    return () => { cleanup(); preference.removeEventListener("change", setup); };
  }, []);
  return <div ref={root} className={className}>{children}</div>;
}
