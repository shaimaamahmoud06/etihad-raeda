import { Link } from "@/i18n/navigation";
import { nameIn, nameIsArabic, projects, type ProjectView } from "@/content/pages/projects";
import type { Locale } from "@/content/types";
import { fill } from "@/lib/format";
import { Arrow } from "@/components/ui/Arrow";
import { ProjectImage } from "./ProjectImage";

/* One project in the /projects grid: cover, name, photo count. Opens its gallery. */
export function ProjectTile({ project: p, locale, wide }: { project: ProjectView; locale: Locale; wide: boolean }) {
  const name = nameIn(p, locale);
  const arabicName = nameIsArabic(p, locale);
  return (
    <article id={p.slug} className="pt" data-wide={wide ? "" : undefined}>
      <Link href={`/projects/${p.slug}`} className="pt-link">
        <figure className="pt-photo photo">
          <div className="photo-media" data-photo-media="">
            <ProjectImage
              slug={p.slug}
              id={p.cover}
              alt={name}
              size={wide ? "both" : "sm"}
              sizes={wide ? "(min-width: 768px) 90vw, 100vw" : undefined}
              focus={p.coverFocus}
            />
          </div>
        </figure>
        <div className="pt-words" data-reveal="">
          <h3 className="pt-name display" {...(arabicName && locale === "en" ? { lang: "ar", dir: "rtl" } : {})}>
            {name}
          </h3>
          <span className="pt-count label num">
            {fill(projects.photoCount[locale], { n: p.count })}
            <Arrow />
          </span>
        </div>
      </Link>
    </article>
  );
}
