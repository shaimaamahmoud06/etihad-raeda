import { address, labels } from "@/content/global";
import { showroom } from "@/content/pages/home";
import { SplitWords } from "@/components/ui/SplitWords";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";

/* Ch.10 Showroom. 13 Dec: the empty storefront photo is gone; the map (client's pin) takes its place. */
export function Showroom({ locale }: ChapterProps) {
  const s = showroom;
  return (
    <div className="chapter-pad">
      <div className="shell grid gap-14 lg:grid-cols-12 lg:items-center lg:gap-8">
        <div className="map-frame relative aspect-[4/3] overflow-hidden border border-fg/15 lg:col-span-7 lg:aspect-[5/4]">
          <iframe
            src={address.mapEmbedUrl}
            title={s.mapTag[locale]}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 size-full border-0"
          />
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <SplitWords as="h2" id="ch-showroom-title" text={s.headline[locale]} className="display t-hero" />
          <p data-reveal="" className="t-lead mt-8 text-fg/75">
            {s.body[locale]}
          </p>
          <ul data-reveal="" className="mt-10 border-t border-fg/15">
            {s.details.map((d, i) => (
              <li key={i} className="border-b border-fg/15 py-4">
                <span className={d.pending ? "pending" : ""}>{d[locale]}</span>
              </li>
            ))}
          </ul>
          <div data-reveal="">
            <a href={address.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-solid mt-10">
              {s.directions[locale]}
              <Arrow />
              <span className="sr-only">{labels.newTab[locale]}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
