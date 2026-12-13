import { generations } from "@/content/pages/home";
import { twoDigit } from "@/lib/format";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { SplitWords } from "@/components/ui/SplitWords";
import type { ChapterProps } from "../registry";

/* Three Generations (replaces the timeline, Nov 29). NOT ON THE HOMEPAGE since 12 Dec (client
   decision); add "generations" to chapterOrder in content/pages/home.ts to bring it back. Compact since 12 Dec: it backs up the
   projects and clients above rather than competing with them. Wide screens: three level columns,
   a landscape photo, the era in gold, a name, one line. Phones: one row per generation, a small
   photo beside the words, so all three read in about one screen. A generation without `text` shows
   no line. No pinning, no sideways scroll. Brief: docs/HOMEPAGE.md → "Three Generations (hidden)". */
export function Generations({ locale }: ChapterProps) {
  const g = generations;
  return (
    <div className="chapter-pad">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <p data-reveal="" className="eyebrow text-gold lg:col-span-3">
            {g.eyebrow[locale]}
          </p>
          <SplitWords as="h2" id="ch-generations-title" text={g.headline[locale]} className="display t-h2 max-w-[22ch] lg:col-span-9" />
        </div>
        <div data-rule="" aria-hidden="true" className="mt-8 h-px bg-fg/15" />

        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6 lg:mt-12 lg:gap-10">
          {g.items.map((item, i) => {
            const pending = Boolean(item.era.pending || item.title.pending || item.text?.pending);
            return (
              <li key={i} className="grid grid-cols-[7rem_1fr] items-start gap-5 md:block">
                <PhotoSlot name={item.photo} locale={locale} className="aspect-[4/5] max-md:[&_.photo-label]:hidden md:aspect-[3/2]" sizes="(min-width: 768px) 33vw, 7rem" />
                <div data-reveal="" className="md:mt-5">
                  <p className="flex items-baseline gap-4">
                    <span className="label num text-[0.68rem] text-fg/55">{twoDigit(i + 1, locale)}</span>
                    <span className={`display num leading-none ${item.era.pending ? "pending text-[1.2rem]" : "text-[clamp(1.75rem,3vw,2.75rem)] text-gold"}`}>
                      {item.era[locale]}
                    </span>
                  </p>
                  <h3 className={`display t-h3 mt-3 md:mt-4 ${item.title.pending ? "pending" : ""}`}>{item.title[locale]}</h3>
                  {item.text && <p className={`mt-2 max-w-[26ch] text-fg/80 ${item.text.pending ? "pending" : ""}`}>{item.text[locale]}</p>}
                  {pending && <span className="pending-tag mt-4 inline-block text-oak">{g.pendingTag[locale]}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
