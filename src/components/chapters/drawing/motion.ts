"use client";

import { scene } from "@/design/motion";
import { gsap } from "@/motion/engine";

/* Pinned for 4.2 screen heights; everything is scrubbed and runs backwards on scroll up.
   The plan comes in a layer per step (12 Dec, the executive office plan):
   0–1.6 Site survey: walls, glass, door, axes · 1.6–2.8 Space planning: marble wall, rug ·
   2.8–4.4 Furniture layout: the desk end, then the seating end · 4.4–5.6 Plan approval: zone
   numbers, section cut, legend. Then a 0.35 hold. */
const END = 5.6;

export function drawingMotion(section: HTMLElement) {
  const stage = section.querySelector<HTMLElement>("[data-plan-stage]");
  const svg = section.querySelector<SVGSVGElement>("[data-plan]");
  if (!stage || !svg) return;
  const q = <T extends Element = SVGElement>(sel: string, root: ParentNode = svg) => Array.from(root.querySelectorAll<T>(sel));
  const layer = (name: string) => svg.querySelector<SVGGElement>(`[data-plan-layer="${name}"]`);

  const survey = layer("survey");
  const zones = layer("zones");
  const furniture = layer("furniture");
  const notes = layer("notes");
  // The furniture pieces: direct children, and the children of its shadow groups.
  const pieces = furniture
    ? Array.from(furniture.children).flatMap((c) => (c.hasAttribute("filter") ? Array.from(c.children) : [c]) as SVGElement[])
    : [];
  const legend = q<HTMLElement>("[data-plan-note]", section);

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: stage,
      pin: true,
      anticipatePin: 1,
      scrub: 1.2,
      start: "top top",
      end: () => `+=${window.innerHeight * scene.drawing}`,
      invalidateOnRefresh: true,
    },
  });

  // Start states: the layers are hidden by CSS (.js-motion); the furniture layer itself shows and
  // its pieces come in one by one.
  if (furniture) gsap.set(furniture, { opacity: 1 });
  gsap.set(pieces, { opacity: 0 });
  gsap.set(legend, { opacity: 0 });

  // 0–1.6 Site survey.
  if (survey) tl.fromTo(survey, { opacity: 0 }, { opacity: 1, duration: 0.9 }, 0.15);
  // 1.6–2.8 Space planning.
  if (zones) tl.fromTo(zones, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.75);
  // 2.8–4.4 Furniture layout, in the order the pieces are drawn (desk end first).
  if (pieces.length) tl.to(pieces, { opacity: 1, duration: 0.35, stagger: { amount: 1.1 } }, 2.9);
  // 4.4–5.6 Plan approval.
  if (notes) tl.fromTo(notes, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 4.5);
  tl.to(legend, { opacity: 1, duration: 0.3, stagger: 0.15 }, 4.7);

  tl.to({}, { duration: 0.35 }, END);
}
