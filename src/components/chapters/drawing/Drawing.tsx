import { drawing } from "@/content/pages/home";
import type { ChapterProps } from "../registry";
import { Plan } from "./Plan";
import "./plan.css";

/* 4. Planning & design: the executive office plan (the same room as the 3D render below). The
   four-step box beside it was removed 13 Dec (its words stay in home.ts → drawing.steps, unused). The plan is an architect's presentation board (Plan.tsx); its title and
   legend are bilingual on both pages, Arabic first. Wording needs the copywriter's review. */

export function Drawing({ locale }: ChapterProps) {
  const d = drawing;
  return (
    <div data-plan-stage="" className="flex min-h-svh items-center pb-6 pt-[calc(var(--header-h)+1.25rem)] sm:pb-10">
      <div className="shell grid w-full gap-y-5 sm:gap-y-8 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-4 lg:row-start-1 lg:self-end">
          <p className="eyebrow text-accent">{d.eyebrow[locale]}</p>
          <h2 id="ch-drawing-title" data-reveal="" className="display t-h2 mt-5 max-w-[16ch]">
            {d.headline[locale]}
          </h2>
          <p data-reveal="" className="mt-6 hidden text-fg/75 sm:block">
            {d.intro[locale]}
          </p>
        </div>

        <figure className="oplan-figure lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <div className="oplan-frame">
            <Plan label={d.planLabel[locale]} />
          </div>
          <figcaption className="oplan-caption oplan-type">
            <p data-plan-note="" className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span aria-hidden="true" className="oplan-dot" />
              <span lang="ar" className="text-[0.95rem]">{d.planTitle.ar}</span>
              <span lang="en" dir="ltr" className="text-[0.62rem] uppercase tracking-[0.24em] text-fg/60">{d.planTitle.en}</span>
            </p>
            <ol className="mt-3 flex flex-wrap gap-x-7 gap-y-2.5">
              {d.legend.map((note, i) => (
                <li key={i} data-plan-note="" className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="oplan-num">{i + 1}</span>
                  <span className="grid leading-tight">
                    <span lang="ar" className="text-[0.82rem]">{note.ar}</span>
                    <span lang="en" dir="ltr" className="text-start text-[0.6rem] uppercase tracking-[0.16em] text-fg/55">{note.en}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p data-plan-note="" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="mt-3 text-[0.68rem] text-fg/50">
              {d.smallPrint[locale]}
            </p>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
