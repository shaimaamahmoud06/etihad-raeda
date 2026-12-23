import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { projects } from "@/content/pages/projects";
import { getFeaturedProjects, getOtherProjects } from "@/lib/projects/data";
import type { Locale } from "@/content/types";
import { localePath } from "@/lib/format";
import { ChapterShell } from "@/components/chapters/ChapterShell";
import { FeaturedProject } from "@/components/projects/FeaturedProject";
import { ProjectTile } from "@/components/projects/ProjectTile";
import { SplitWords } from "@/components/ui/SplitWords";

/* /projects: an editorial index. The featured three first, as large compositions (each has an id,
   so the homepage can link to its place), then the rest in an offset two-column grid with an
   occasional full-width panorama. One column on phones. Every card opens its gallery.
   Data: lib/projects/data.ts (the API, read on every visit). Brief: docs/HOMEPAGE.md → "The projects page". */

/** Reads the galleries on every visit, so a change in /admin shows on the next refresh. */
export const instant = false;

/** Which of the other projects get a full-width panorama card (by position in that list). */
const PANORAMA_AT = new Set([2, 7]);

/** Wide or offset, per position: the second card of each pair sits lower; a panorama resets the pairs. */
function layoutTiles(n: number) {
  const out: { wide: boolean; offset: boolean }[] = [];
  let col = 0;
  for (let i = 0; i < n; i++) {
    const wide = PANORAMA_AT.has(i);
    out.push({ wide, offset: !wide && col % 2 === 1 });
    col = wide ? 0 : col + 1;
  }
  return out;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/projects">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const l = locale as Locale;
  return {
    title: projects.title[l],
    description: projects.intro[l],
    alternates: {
      canonical: localePath("/projects", l),
      languages: { ar: "/projects", en: "/en/projects", "x-default": "/projects" },
    },
  };
}

export default async function ProjectsPage({ params }: PageProps<"/[locale]/projects">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const p = projects;
  const [featuredProjects, otherProjects] = await Promise.all([
    getFeaturedProjects(),
    getOtherProjects(),
  ]);

  const tiles = layoutTiles(otherProjects.length).map((t, i) => ({ ...t, item: otherProjects[i] }));

  return (
    <ChapterShell name="projects" tone="stone" labelledBy="projects-title" depth={false}>
      <div className="chapter-pad pt-[calc(var(--header-h)+5rem)]">
        <div className="shell">
          <SplitWords as="h1" id="projects-title" text={p.title[l]} className="display t-h1" />
          <p data-reveal="" className="t-lead mt-6 max-w-[40rem] text-fg/75">
            {p.intro[l]}
          </p>
          <div data-rule="" aria-hidden="true" className="mt-12 h-px bg-fg/15" />

          <h2 className="label mt-14 text-[0.72rem] tracking-[0.18em] text-accent uppercase lg:mt-20">{p.featuredLabel[l]}</h2>
          <div className="mt-10 grid gap-y-24 lg:mt-14 lg:gap-y-36">
            {featuredProjects.map((item, i) => (
              <FeaturedProject key={item.slug} project={item} index={i} total={featuredProjects.length} locale={l} mode="index" />
            ))}
          </div>

          <div data-rule="" aria-hidden="true" className="mt-28 h-px bg-fg/15 lg:mt-36" />
          <h2 className="label mt-14 text-[0.72rem] tracking-[0.18em] text-accent uppercase">{p.moreLabel[l]}</h2>

          <ul className="pt-grid mt-12 lg:mt-16">
            {tiles.map(({ item, wide, offset }) => (
              <li key={item.slug} className={wide ? "pt-cell-wide" : offset ? "pt-cell-offset" : ""}>
                <ProjectTile project={item} locale={l} wide={wide} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ChapterShell>
  );
}
