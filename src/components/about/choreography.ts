import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { openingView, type StudioView } from "./view";

export function openLaptop(view: StudioView, compact: boolean, draw: () => void) {
  const angle = compact ? 0.78 : 1;
  return gsap.timeline({ onUpdate: draw, defaults: { ease: "power2.inOut" } })
    .fromTo(view, { light: 0.03, rim: 0.2, reflection: -65 },
      { light: 1, rim: 3, reflection: 0, duration: 1.45 }, 0)
    .fromTo(view, { sweep: -3 }, { sweep: 3, duration: 1.04, ease: "sine.inOut" }, 0)
    .to(view, { beam: 5, duration: 0.46, repeat: 1, yoyo: true }, 0)
    .fromTo(view, { open: 7, pitch: 32, roll: -4, yaw: -12 * angle, scale: 0.74 },
      { open: 84, pitch: 17, roll: 7 * angle, yaw: 33 * angle, scale: 0.92, duration: 1.44 }, 0.13)
    .fromTo(view, { glow: 0 }, { glow: 0.88, duration: 0.72 }, 0.82)
    .to(view, { open: 79, pitch: 18, scale: 0.91, duration: 0.43, ease: "sine.out" }, 1.57);
}

export function choreograph(stage: HTMLElement, frame: HTMLElement, aura: HTMLElement, view: StudioView,
  compact: boolean, draw: () => void) {
  const chapters = stage.nextElementSibling as HTMLElement;
  const story = chapters.querySelector<HTMLElement>('[data-chapter="story"]');
  const values = chapters.querySelector<HTMLElement>('[data-chapter="values"]')!;
  const finale = chapters.querySelector<HTMLElement>('[data-chapter="finale"]')!;
  const angle = compact ? 0.78 : 1;
  const start = () => Number.parseFloat(getComputedStyle(stage).top) + (compact ? stage.offsetHeight : 0);
  const sequence = gsap.timeline({ paused: true, onUpdate: draw, defaults: { ease: "sine.inOut" } });

  function measure() {
    const available = Math.max(1, window.innerHeight - start());
    const end = chapters.offsetHeight;
    const fade = Math.min(available, finale.offsetHeight);
    sequence.pause(0).clear()
      .set(view, { ...openingView, yaw: openingView.yaw * angle, roll: openingView.roll * angle }, 0)
      .set(aura, { xPercent: 0, yPercent: 0, scale: 1, opacity: 1 }, 0);

    if (story) {
      const span = Math.min(story.offsetTop, available * (compact ? 0.96 : 1.6));
      const enter = story.offsetTop - span;
      sequence
        .to(view, { yaw: 3, pitch: 23, roll: 0, open: 96, glow: 1.2, rim: 5,
          reflection: 38, scale: 0.98, duration: span * 0.45 }, enter)
        .to(view, { yaw: -26 * angle, pitch: 12, roll: -5 * angle, open: 109,
          glow: 1.08, rim: 3.6, reflection: 63, scale: 0.88, duration: span * 0.55 }, enter + span * 0.45)
        .to(aura, { xPercent: compact ? 6 : 19, yPercent: -4, scale: 1.12, duration: span * 0.45 }, enter)
        .to(aura, { xPercent: -3, yPercent: 5, scale: 0.94, duration: span * 0.55 }, enter + span * 0.45);
    }

    const tilt = Math.min(available, values.offsetTop);
    const turn = Math.min(available, finale.offsetTop - values.offsetTop);
    sequence
      .to(view, { open: 101, pitch: compact ? 55 : 66, yaw: -14 * angle, roll: -6 * angle,
        scale: 0.98, glow: 0.64, light: 1.17, rim: 4.6, reflection: 106, duration: tilt }, values.offsetTop - tilt)
      .to(aura, { xPercent: 5, yPercent: -6, scale: 1.09, opacity: 0.75, duration: tilt }, values.offsetTop - tilt)
      .to(view, { open: 105, yaw: 0, pitch: 9, roll: 0, scale: 0.86,
        light: 1, glow: 1.06, rim: 3.4, reflection: 22, duration: turn }, finale.offsetTop - turn)
      .to(aura, { xPercent: 0, yPercent: 1, scale: 1.16, opacity: 1, duration: turn }, finale.offsetTop - turn)
      .to(view, { light: 0.24, glow: 0.18, rim: 0.45, duration: fade }, end - fade)
      .to(aura, { opacity: 0, scale: 0.85, duration: fade }, end - fade);
  }

  measure();
  ScrollTrigger.create({
    trigger: chapters, start: () => "top " + start(), end: () => "+=" + chapters.offsetHeight,
    animation: sequence, scrub: 0.5, onRefreshInit: measure,
  });

  if (story && !compact) {
    const center = () => (stage.clientWidth - frame.offsetWidth) / 2 - frame.offsetLeft;
    const move = gsap.timeline({ defaults: { ease: "sine.inOut", duration: 1 } })
      .to(frame, { x: center, scale: 1.12 })
      .to(frame, { x: 0, scale: 1 });
    ScrollTrigger.create({
      trigger: story, start: () => "top " + (start() + stage.offsetHeight * 1.34),
      end: () => "top " + (start() + stage.offsetHeight * 0.46),
      animation: move, invalidateOnRefresh: true, scrub: true,
    });
  }
}
