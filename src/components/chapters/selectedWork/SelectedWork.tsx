import { Link } from "@/i18n/navigation";
import { selectedWork } from "@/content/pages/home";
import { FeaturedProject } from "@/components/projects/FeaturedProject";
import { SplitWords } from "@/components/ui/SplitWords";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";

/* 3. Selected projects: a headline and one short line, then the three featured projects as layered
   editorial compositions (big Arabic name over the cover's edge, italic accent, real metadata, glass
   card). Each links to its place on /projects; "See all projects" sits under them.
   Data: lib/projects/data.ts (API/fallback) merged onto src/content/pages/projects.ts photos. Brief: docs/HOMEPAGE.md → "3. Selected projects". */

export function SelectedWork({ locale, featuredProjects }: ChapterProps) {
  const w = selectedWork;
  // Featured order/names from the catalogue API (lib/projects/data.ts), not the static list.
  const items = featuredProjects.slice(0, w.count);
  return (
    <div className="chapter-pad">
      <div className="shell">
        <SplitWords as="h2" id="ch-selectedWork-title" text={w.headline[locale]} className="display t-h2" />
        <p data-reveal="" className="mt-6 max-w-[36rem] text-fg/70">
          {w.intro[locale]}
        </p>
        <div data-rule="" aria-hidden="true" className="mt-8 h-px bg-fg/15" />

        <ul className="mt-14 grid gap-y-16 lg:mt-20 lg:gap-y-28">
          {items.map((p, i) => (
            <li key={p.slug}>
              <FeaturedProject project={p} index={i} total={items.length} locale={locale} mode="home" />
            </li>
          ))}
        </ul>

        <div data-reveal="" className="mt-20 flex justify-center lg:mt-28">
          <Link href={w.allLink.href} className="btn btn-solid">
            {w.allLink.label[locale]}
            <Arrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
