import { descent } from "@/content/pages/home";
import { scene } from "@/design/motion";
import { Link } from "@/i18n/navigation";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";
import "./descent.css";

/* 5b. The descent: the office from straight above (it follows the drawn plan), down through the
   ceiling, then a walk to the desk. One continuous 3D move scrubbed by scroll, played by the frame
   player (src/motion/hero-walk.ts) on a canvas. The frames are transparent outside the room, so the
   section's own background shows around the top-down view. The first frame is the still version
   (reduced motion, Save-Data, no JavaScript) and the first paint; the canvas takes over once it
   has drawn. A short caption ("From plan to place") comes just before it (12 Dec); the stage is
   role="img" with the full description for screen readers. */
export function Descent({ locale }: ChapterProps) {
  const d = descent;
  const first = (variant: "desktop" | "phone", fmt: "avif" | "webp" = "webp") => `${d.base}/${variant}/${fmt}/f001.${fmt}`;

  return (
    <>
      {/* The caption sits just before the scene, in normal flow, so it has scrolled away by the time
          the stage pins: the render itself carries no words. */}
      <div className="shell pt-[clamp(4rem,12vh,7rem)]">
        <h2 id="ch-descent-title" data-reveal="" className="display t-h3">
          {d.caption[locale]}
        </h2>
        <p data-reveal="" className="mt-3 max-w-[34rem] text-fg/70">
          {d.captionText[locale]}
        </p>
      </div>
      <div data-descent-scene="" className="descent-scene relative" style={{ "--descent-scene": scene.descent } as React.CSSProperties}>
        <div data-descent-stage="" className="descent-stage h-svh overflow-hidden">
          {/* The picture alone is the image for screen readers; the words and button sit beside it. */}
          <div role="img" aria-label={d.srText[locale]} className="absolute inset-0">
            <picture data-descent-poster="">
              <source media="(orientation: portrait)" type="image/avif" srcSet={first("phone", "avif")} />
              <source media="(orientation: portrait)" type="image/webp" srcSet={first("phone")} />
              <source type="image/avif" srcSet={first("desktop", "avif")} />
              <img src={first("desktop")} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            </picture>
            <canvas data-descent-canvas="" aria-hidden="true" className="descent-canvas absolute inset-0 h-full w-full" />
          </div>
          {/* 13 Dec: late in the scroll a line appears low on the right over a soft fade, then a centred button to the products
              (timing in descent/motion.ts). Visible as is without motion. */}
          <div data-descent-fade="" aria-hidden="true" className="descent-fade" />
          <div className="descent-overlay">
            <p data-descent-line="" className="descent-line">
              {d.line[locale]}
            </p>
            <Link data-descent-cta="" href={d.cta.href} className="btn btn-on-dark descent-cta">
              {d.cta.label[locale]}
              <Arrow />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
