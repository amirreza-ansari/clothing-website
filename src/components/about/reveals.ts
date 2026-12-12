import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function revealCopy(main: HTMLElement, compact: boolean, playIntro: boolean) {
  const opening = main.querySelector<HTMLElement>('[data-chapter="opening"]')!;
  const indicator = opening.querySelector("a")!;
  const speed = compact ? 0.76 : 1;
  const rise = { opacity: 0, y: compact ? 12 : 26, duration: 0.58, ease: "power3.out" };
  const events = new AbortController();

  function heading(section: HTMLElement) {
    return gsap.timeline({ paused: true })
      .fromTo(section.firstElementChild, { "--rule": 0, opacity: 0 },
        { "--rule": 1, opacity: 1, duration: 0.56, ease: "power2.out" })
      .from(section.querySelectorAll("[data-line]"), {
        yPercent: compact ? 48 : 106, opacity: 0, duration: 0.84, stagger: 0.13, ease: "power3.out",
      }, 0.13);
  }

  function reveal(trigger: Element, timeline: gsap.core.Timeline) {
    timeline.timeScale(1 / speed);
    const finish = () => { timeline.progress(1).pause(); };
    trigger.addEventListener("focusin", finish, { once: true, signal: events.signal });
    ScrollTrigger.create({
      trigger, start: "top 91%", end: "bottom top", once: true,
      onEnter: () => timeline.play(), onLeave: finish,
    });
  }

  if (playIntro) {
    const arrow = indicator.querySelector("svg")!;
    const intro = heading(opening)
      .from(opening.querySelectorAll("p"), { ...rise, stagger: 0.14 }, 0.41)
      .fromTo(opening.querySelector("[data-line]"), { backgroundPosition: "0% 50%" },
        { backgroundPosition: "100% 50%", duration: 1, ease: "power2.inOut" }, 0.56)
      .from(indicator, { opacity: 0, duration: 0.54 }, 1.04)
      .timeScale(1 / speed).play();
    const pulse = gsap.to(arrow, {
      y: 5, duration: 0.38, delay: 1.54 * speed, repeat: 3, yoyo: true, ease: "sine.inOut",
    });
    function finishIntro() {
      intro.progress(1).pause();
      pulse.progress(0).kill();
    }
    window.addEventListener("scroll", finishIntro, { once: true, passive: true, signal: events.signal });
    indicator.addEventListener("focus", finishIntro, { once: true, signal: events.signal });
  }

  for (const section of main.querySelectorAll<HTMLElement>("[data-chapter]:not(:first-child)")) {
    const title = heading(section);
    const links = section.querySelectorAll("a");
    if (links.length) title.from(links, { ...rise, stagger: 0.13 }, 0.55);
    reveal(section, title);
    for (const [index, paragraph] of section.querySelectorAll(":scope > p").entries()) {
      reveal(paragraph, gsap.timeline({ paused: true }).from(paragraph, rise, Math.min(index, 3) * 0.12));
    }
    for (const [index, row] of section.querySelectorAll("li").entries()) {
      reveal(row, gsap.timeline({ paused: true })
        .fromTo(row, { "--rule": 0 }, { "--rule": 1, duration: 0.65, ease: "power2.out" }, index * 0.11)
        .from(row.children, { ...rise, stagger: 0.12 }, "<0.07"));
    }
  }
  const contact = main.querySelector("[data-contact]");
  if (contact) {
    reveal(contact, gsap.timeline({ paused: true }).from(contact.children, { ...rise, stagger: 0.12 })
      .from(contact.querySelectorAll("svg"), { scale: 0.65, duration: 0.46, stagger: 0.12 }, 0));
  }
  return () => events.abort();
}
