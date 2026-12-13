"use client";

import { duration, ease, stagger, distance } from "@/design/motion";
import { gsap } from "@/motion/engine";
import { introDelay } from "@/motion/intro";
import { markOpeningReady } from "@/motion/opening-ready";

/* Screen 1. The film starts loading at once (it is about 0.25 MB) and plays behind the intro
   curtains, so it is already moving when they open. Then the words arrive once: the
   headline word by word, then the buttons. Nothing here is tied to the scroll.
   With reduced motion this file never runs: the poster stays, still. */
export function openingMotion(section: HTMLElement) {
  const cleanups: (() => void)[] = [];

  // The film. Save-Data keeps the poster only.
  const video = section.querySelector<HTMLVideoElement>("[data-opening-video]");
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (video && !saveData) {
    const onPlaying = () => video.classList.add("is-playing");
    const onReady = () => markOpeningReady();
    video.addEventListener("playing", onPlaying, { once: true });
    video.addEventListener("canplaythrough", onReady, { once: true });
    video.preload = "auto";
    video.load();
    video.play().catch(() => markOpeningReady()); // autoplay refused (e.g. Low Power Mode): poster stays

    // Pause while screen 1 is off screen, so it costs nothing further down the page.
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    });
    obs.observe(video);
    cleanups.push(() => {
      obs.disconnect();
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("canplaythrough", onReady);
      video.pause();
    });
  } else {
    markOpeningReady();
  }

  // The words.
  const words = section.querySelectorAll("[data-word]");
  const fades = Array.from(section.querySelectorAll("[data-opening-fade]"));
  const wordsEnd = duration.word + stagger.words * (words.length - 1);
  const tl = gsap.timeline({ delay: introDelay() });
  tl.fromTo(words, { opacity: 0, y: `${distance.wordRise}em` }, { opacity: 1, y: 0, duration: duration.word, ease: ease.reveal, stagger: stagger.words }, 0.25);
  tl.fromTo(fades, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: duration.reveal, ease: ease.reveal, stagger: stagger.items }, Math.max(0.4, wordsEnd - 0.6));
  cleanups.push(() => tl.kill());

  return () => cleanups.forEach((c) => c());
}
