"use client";

import { useEffect, useLayoutEffect } from "react";
import Lenis from "lenis";
import { usePathname } from "@/i18n/navigation";
import { effects, lenis as lenisConfig } from "@/design/motion";
import { gsap, ScrollTrigger } from "@/motion/engine";
import { getLenis, setLenis } from "@/motion/lenis-store";

/* Smooth scrolling for mouse-wheel only; touch devices scroll natively (§6.2).
   Off with reduced motion, ?motion=reduce, or the effect switch. Driven by GSAP's ticker. */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    if (!effects.smoothScroll || document.documentElement.classList.contains("force-reduce")) return;

    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let instance: Lenis | null = null;
    const tick = (time: number) => instance?.raf(time * 1000);

    const start = () => {
      if (instance) return;
      instance = new Lenis({ duration: lenisConfig.duration, easing: lenisConfig.easing, anchors: lenisConfig.anchors });
      instance.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(instance);
    };
    const stop = () => {
      if (!instance) return;
      gsap.ticker.remove(tick);
      instance.destroy();
      instance = null;
      setLenis(null);
    };
    const sync = () => (mq.matches ? stop() : start());
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop();
    };
  }, []);

  // On every route change, jump to the top immediately, unless the link names a place on the
  // page (/projects#slug from the homepage): then land there, below the header (its scroll-margin).
  // A layout effect, and this component sits before <main>, so it runs before the new page's
  // ScrollTriggers are made: made at the old page's scroll depth, every "once" trigger fired and
  // killed itself mid-refresh (TypeError "reading 'end'"), seen on the long /projects page (Dec 10).
  useLayoutEffect(() => {
    const l = getLenis();
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (target) {
      const land = () => {
        const y = target.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      };
      land();
      // Once more after the new page has settled (its words are split and measured a frame later).
      const raf = requestAnimationFrame(() => requestAnimationFrame(land));
      return () => cancelAnimationFrame(raf);
    }
    if (l) l.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
