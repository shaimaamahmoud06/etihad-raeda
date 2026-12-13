"use client";

/* The bandwidth hand-off. Screen 1's film is small (about 0.25 MB) but it must arrive first.
   Anything heavy that loads in the background (the coming 3D frame animation) should wait on
   `openingReady` before it starts downloading, so it never competes with screen 1, and then has
   the connection to itself:

     import { openingReady } from "@/motion/opening-ready";
     await openingReady;  // then start the frame loader

   Resolved when the film can play through, when it is skipped (reduced motion, Save-Data), or
   after `maxWaitMs` at the latest, so a stalled film never blocks the rest of the page. */

const maxWaitMs = 4000;

let resolve: () => void = () => {};
export const openingReady = new Promise<void>((r) => {
  resolve = r;
});

if (typeof window !== "undefined") setTimeout(() => resolve(), maxWaitMs);

export function markOpeningReady() {
  resolve();
}
