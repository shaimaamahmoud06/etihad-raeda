"use client";

import { duration, ease, statementWords as w, trigger } from "@/design/motion";
import { gsap } from "@/motion/engine";

/* 1b. Statement. Two quiet movements on top of the shared presets (pillar rules draw, titles rise):
   1. The sentence lights up word by word as it is read: scroll-scrubbed, runs back on scroll up,
      never fully dark (statementWords in design/motion.ts).
   2. Every number counts up once from 0 when it comes into view, in Western digits without
      separators (as written in the copy). Its width is held while it counts, so nothing reflows.
   Reduced motion never runs this: the server markup is the final state. */

export function statementMotion(section: HTMLElement) {
  const text = section.querySelector<HTMLElement>(".st-text");
  const words = Array.from(section.querySelectorAll<HTMLElement>("[data-st-word]"));
  if (text && words.length) {
    gsap.fromTo(
      words,
      { opacity: w.unlit },
      {
        opacity: 1,
        ease: "none",
        stagger: 0.1,
        scrollTrigger: { trigger: text, start: w.start, end: w.end, scrub: w.smooth },
      },
    );
  }

  const nums = Array.from(section.querySelectorAll<HTMLElement>("[data-stat]"));
  const restore: (() => void)[] = [];
  let alive = true;
  // Created later than the chapter's matchMedia, so held in their own context to be reverted.
  const later = gsap.context(() => {});
  // Measured once the brand fonts are in, in em so it survives the fluid type sizes.
  document.fonts.ready.then(() => {
    if (!alive) return;
    later.add(() => {
      for (const el of nums) {
        const target = Number(el.dataset.stat);
        if (!Number.isFinite(target)) continue;
        const final = el.textContent ?? "";
        const em = el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
        el.style.minWidth = `${em}em`;
        const state = { n: 0 };
        el.textContent = "0";
        gsap.to(state, {
          n: target,
          duration: duration.count,
          ease: ease.settle,
          onUpdate: () => {
            el.textContent = String(Math.round(state.n));
          },
          onComplete: () => {
            el.style.minWidth = "";
          },
          scrollTrigger: { trigger: el, start: trigger.word, once: true },
        });
        restore.push(() => {
          el.textContent = final;
          el.style.minWidth = "";
        });
      }
    });
  });

  return () => {
    alive = false;
    later.revert();
    restore.forEach((r) => r());
  };
}
