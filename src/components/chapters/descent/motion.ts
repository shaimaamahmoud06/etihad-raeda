"use client";

import { descent } from "@/content/pages/home";
import { descentPlayer as cfg } from "@/design/motion";
import { gsap, ScrollTrigger, scheduleRefresh } from "@/motion/engine";
import { getLenis } from "@/motion/lenis-store";
import { openingReady } from "@/motion/opening-ready";
import { WalkPlayer, variantFor, type Manifest } from "@/motion/hero-walk";
// The frame lists ship with the page's code, so the first frames are requested without waiting for
// a manifest round trip.
import desktopManifest from "../../../../public/office-descent/v2/desktop/manifest.json";
import phoneManifest from "../../../../public/office-descent/v2/phone/manifest.json";

const manifests = { desktop: desktopManifest as unknown as Manifest, phone: phoneManifest as unknown as Manifest };

/* The descent: the scroll through the tall scene drives the frame player. Frames start loading once
   screen 1's film is ready (openingReady), while the visitor is still reading the sections above, and
   stay loaded until the visitor is well past. Frames are never blended (blendGap 0), and a still picture
   settles on one whole frame: no dissolves, no ghosting. */
export function descentMotion(section: HTMLElement) {
  const scene = section.querySelector<HTMLElement>("[data-descent-scene]");
  const canvas = section.querySelector<HTMLCanvasElement>("[data-descent-canvas]");
  const poster = section.querySelector<HTMLElement>("[data-descent-poster]");
  if (!scene || !canvas) return;

  // Save-Data gets the first frame only, in a one-screen section.
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) {
    scene.dataset.descent = "off";
    scheduleRefresh();
    return () => delete scene.dataset.descent;
  }

  // Where smooth scroll is taking the page, as progress through the descent, so the frames on the
  // way are decoded first. null when it isn't animating (touch, keyboard, scrollbar).
  const st: { trigger?: ScrollTrigger } = {};
  const heading = () => {
    const lenis = getLenis();
    const trigger = st.trigger;
    if (!trigger || !lenis || lenis.isScrolling !== "smooth") return null;
    const span = trigger.end - trigger.start;
    return span > 0 ? gsap.utils.clamp(0, 1, (lenis.targetScroll - trigger.start) / span) : null;
  };

  let progress = 0;
  let active = false;
  let dead = false;
  let player: WalkPlayer | null = null;

  const makePlayer = () => {
    const variant = variantFor();
    const p = new WalkPlayer(canvas, {
      base: descent.base,
      variant,
      manifest: manifests[variant],
      heading,
      transparent: true,
      blendGap: cfg.blendGap,
      settle: true,
      onFirstFrame: () => {
        gsap.set(canvas, { opacity: 1 });
        // The poster is a transparent frame too: it must go, or it would show through.
        if (poster) gsap.set(poster, { autoAlpha: 0 });
      },
    });
    p.setProgress(progress, true);
    p.setActive(active);
    void p.start();
    return p;
  };

  // Nothing downloads before screen 1's film can play.
  void openingReady.then(() => {
    if (!dead) player = makePlayer();
  });

  let measured = false;
  st.trigger = ScrollTrigger.create({
    trigger: scene,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
      progress = self.progress;
      player?.setProgress(progress);
    },
    onRefresh: (self) => {
      progress = self.progress;
      player?.setProgress(progress, !measured);
      measured = true;
    },
  });

  // 13 Dec: the line rises in a little past the middle of the scroll, the button a little later;
  // both stay for the rest of the walk. Scrubbed, so scrolling back takes them away again.
  const line = section.querySelector<HTMLElement>("[data-descent-line]");
  const cta = section.querySelector<HTMLElement>("[data-descent-cta]");
  const words = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: scene, start: "top top", end: "bottom bottom", scrub: 0.4 },
  });
  const fade = section.querySelector<HTMLElement>("[data-descent-fade]");
  if (fade) words.fromTo(fade, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.07 }, cfg.lineAt);
  if (line) words.fromTo(line, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.07 }, cfg.lineAt);
  if (cta) words.fromTo(cta, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.06 }, cfg.ctaAt);
  words.set({}, {}, 1); // the timeline spans the whole scroll, so the positions above are progress

  // Active from far above (so the frames are in before the visitor arrives) to a little past.
  const activeObs = new IntersectionObserver(
    ([e]) => {
      active = e.isIntersecting;
      player?.setActive(active);
    },
    { rootMargin: cfg.activeMargin },
  );
  activeObs.observe(scene);

  // Turning a phone or resizing across portrait/landscape swaps the frame set.
  const orientation = matchMedia("(orientation: portrait)");
  const onOrientation = () => {
    if (!player) return;
    player.destroy();
    gsap.set(canvas, { opacity: 0 });
    if (poster) gsap.set(poster, { autoAlpha: 1 });
    player = makePlayer();
  };
  orientation.addEventListener("change", onOrientation);

  return () => {
    dead = true;
    orientation.removeEventListener("change", onOrientation);
    activeObs.disconnect();
    words.scrollTrigger?.kill();
    words.revert();
    st.trigger?.kill();
    player?.destroy();
  };
}
