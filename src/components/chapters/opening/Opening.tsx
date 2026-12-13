import { Link } from "@/i18n/navigation";
import { opening } from "@/content/pages/home";
import { SplitWords } from "@/components/ui/SplitWords";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";
import "./opening.css";

/* 1. Opening (screen 1): the showroom at night, a 3-second film that loops without a seam.
   Only the headline and two buttons, centred in the night sky above the building, never over it. The poster (the
   film's first frame) paints at once; the film takes over when it plays, and the swap can't be
   seen because they are the same picture. Every screen gets the 16:9 film (13 Dec): on tall
   screens it is shrunk so the whole building shows with sky on both sides, and its sky and road
   run on into plain night above and dark ground below (globals.css → "Opening").
   Brief: docs/HOMEPAGE.md → "1. Opening". */
export function Opening({ locale }: ChapterProps) {
  const o = opening;
  const f = o.film;
  return (
    <div className="opening relative h-svh min-h-[36rem] overflow-hidden">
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
      {/* Tall screens only: the picture's own sky fades into plain night above it, and its road
          into dark ground below it. Hidden on wide screens, where the picture fills the screen. */}
      <div aria-hidden="true" className="opening-run opening-run-sky" />
      <div aria-hidden="true" className="opening-run opening-run-ground" />
      <p className="sr-only">{o.filmLabel[locale]}</p>

      {/* A soft darkening at the very top (for the header) and the bottom (for the scroll cue).
          The sky is already dark, so the words need nothing heavier. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[22%] bg-[linear-gradient(to_bottom,rgb(5_6_9/.55),transparent)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[16%] bg-[linear-gradient(to_top,rgb(5_6_9/.5),transparent)]" />

      {/* The sky zone: from under the header down to just above the roofline, worked out from how
          the picture is cropped at this screen shape (globals.css → .opening-sky). The headline and
          buttons are centred inside it and shrink to fit it, so they can never reach the building. */}
      <div className="opening-sky absolute inset-x-0 flex items-center justify-center text-center">
        <div className="shell flex flex-col items-center">
          <SplitWords
            as="h1"
            id="ch-opening-title"
            text={o.headline[locale]}
            mode="manual"
            className="opening-title display max-w-[24ch] text-stone [text-shadow:0_2px_30px_rgb(5_6_9/.55)] [:root[lang=ar]_&]:max-w-[15ch]"
          />
          <div data-reveal="manual" data-opening-fade="" className="opening-actions flex w-full flex-col items-center gap-4 sm:w-auto sm:flex-row sm:gap-8">
            <Link href={o.primary.href} className="btn btn-on-dark sm:w-auto">
              {o.primary.label[locale]}
              <Arrow />
            </Link>
            <Link href={o.secondary.href} className="link-line text-stone">
              {o.secondary.label[locale]}
            </Link>
          </div>
        </div>
      </div>

      <div data-reveal="manual" data-opening-fade="" aria-hidden="true" className="opening-cue absolute bottom-6 left-1/2 h-14 w-px -translate-x-1/2 overflow-hidden bg-stone/15" />
    </div>
  );
}
