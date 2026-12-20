import { Link } from "@/i18n/navigation";
import { opening } from "@/content/pages/home";
import { Arrow } from "@/components/ui/Arrow";
import { SplitWords } from "@/components/ui/SplitWords";
import { wordmarkPath, wordmarkSky } from "./wordmark";
import type { ChapterProps } from "../registry";
import "./opening.css";

/* 1. Opening (screen 1): the showroom at night under slow clouds, an 8.8-second film that loops
   without a seam. Since 20 Dec there is no headline: the name «الإتحاد الرائدة» stands in the sky, tucked behind
   the roof (wordmark.ts), with two
   small, glassy actions in the bottom corner (over the dark road, never over the building) and the
   scroll cue. The poster (the film's first frame) paints at once; the film takes over when it
   plays, and the swap can't be seen because they are the same picture. On tall screens the 16:9
   film is shrunk so the whole building shows with sky on both sides, and its sky runs on into
   plain night above it (opening.css).
   Brief: docs/HOMEPAGE.md → "1. Opening". */
export function Opening({ locale }: ChapterProps) {
  const o = opening;
  const f = o.film;
  return (
    <div className="opening relative overflow-hidden">
      <img src={f.desktop.poster} alt="" fetchPriority="high" className="opening-media" />
      <video
        data-opening-video=""
        aria-hidden="true"
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        className="opening-media opening-video"
      >
        <source src={f.desktop.video} type="video/mp4" />
      </video>
      {/* Tall screens only: the picture's own sky fades into plain night above it. */}
      <div aria-hidden="true" className="opening-run opening-run-sky" />
      <div aria-hidden="true" className="opening-run opening-run-ground" />

      {/* The wordmark «الإتحاد الرائدة» (20 Dec), standing in the sky behind the building: a layer
          laid exactly over the film's picture (same box, same crop; globals.css → .opening-mark),
          drawn in the film's own pixels and clipped to the sky, so the roof covers the bottom of the
          letters. The camera never moves, so one outline holds for the whole loop. */}
      <svg aria-hidden="true" className="opening-mark" viewBox="0 0 1920 1080" preserveAspectRatio="none" focusable="false">
        <defs>
          <clipPath id="opening-sky">
            <path d={wordmarkSky} />
          </clipPath>
        </defs>
        <g clipPath="url(#opening-sky)">
          <path className="opening-mark-glyphs" d={wordmarkPath} />
        </g>
      </svg>

      <h1 id="ch-opening-title" className="sr-only">
        {o.srTitle[locale]}
      </h1>
      <p className="sr-only">{o.filmLabel[locale]}</p>

      {/* A light veil at the very top (for the header) and the bottom (for the actions). */}
      <div aria-hidden="true" className="opening-veil-top absolute inset-x-0 top-0" />
      <div aria-hidden="true" className="opening-veil-bottom absolute inset-x-0 bottom-0" />

      <div className="opening-actions-wrap absolute inset-x-0">
        <div className="shell">
          {/* Tall screens only (20 Dec): the client's headline, above the actions. Hidden on wide
              screens, where the wordmark stands alone (opening.css → .opening-headline). */}
          <SplitWords as="p" text={o.headline[locale]} mode="manual" className="opening-headline display text-stone" />
          <div data-opening-fade="" className="opening-actions">
            <Link href={o.primary.href} className="btn btn-glass">
              {o.primary.label[locale]}
              <Arrow />
            </Link>
            <Link href={o.secondary.href} className="link-line opening-link">
              {o.secondary.label[locale]}
            </Link>
          </div>
        </div>
      </div>

      <div data-opening-fade="" aria-hidden="true" className="opening-cue absolute bottom-6 left-1/2 h-14 w-px -translate-x-1/2 overflow-hidden bg-stone/15" />
    </div>
  );
}
