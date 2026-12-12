import { Link } from "@/i18n/navigation";
import { nameIn, nameIsArabic, projects, type ProjectView } from "@/content/pages/projects";
import type { Locale } from "@/content/types";
import { fill, twoDigit } from "@/lib/format";
import { Arrow } from "@/components/ui/Arrow";
import { ProjectImage } from "./ProjectImage";

/* A featured project as an editorial composition: a big Arabic name layered over the edge of the
   cover, a small italic accent, real metadata only (position and photo count), and a glass card.
   mode "home": the dark, layered version on the homepage; the whole thing links to its place on /projects.
   mode "index": the calmer version at the top of /projects; it links to the gallery.
   Three variants (by position) so the three feel like one family without being copies.
   The cover runs edge to edge of the screen (Dec 11); the words and card stay on the page grid. */

export function FeaturedProject({
  project: p,
  index,
  total,
  locale,
  mode,
}: {
  project: ProjectView;
  index: number;
  total: number;
  locale: Locale;
  mode: "home" | "index";
}) {
  const name = nameIn(p, locale);
  const arabicName = nameIsArabic(p, locale);
  const n = twoDigit(index + 1, locale);
  const count = fill(projects.photoCount[locale], { n: p.count });
  const accent = p.name.en && locale === "ar" ? p.name.en : fill(projects.accent[locale], { n });
  const href = mode === "home" ? { pathname: "/projects", hash: p.slug } : `/projects/${p.slug}`;

  return (
    <article className="fp" data-mode={mode} data-variant={index % 3} {...(mode === "index" ? { id: p.slug } : {})}>
      <Link href={href} className="fp-link" aria-label={`${name} — ${count}`}>
        <div className="fp-meta label num" aria-hidden="true">
          <span>
            {n} <span className="fp-meta-of">/ {twoDigit(total, locale)}</span>
          </span>
          <span>{count}</span>
        </div>

        <div className="fp-stage">
          <figure className="fp-photo photo">
            <div className="photo-media" data-photo-media="">
              <ProjectImage
                slug={p.slug}
                id={p.cover}
                alt={name}
                size="both"
                sizes="100vw"
                focus={p.coverFocus}
              />
            </div>
            <div className="fp-scrim" aria-hidden="true" />
            {p.coverProvisional && (
              <span className="fp-provisional label" aria-hidden="true">
                {locale === "ar" ? "غلاف مؤقت · بانتظار الموافقة" : "Provisional cover · awaiting approval"}
              </span>
            )}
          </figure>

          <div className="fp-words">
            <span className="fp-accent ltr" lang="en" dir="ltr">
              {accent}
            </span>
            <h3 className="fp-name" {...(arabicName && locale === "en" ? { lang: "ar", dir: "rtl" } : {})}>
              {name}
            </h3>
          </div>

          <div className="fp-card" aria-hidden="true">
            <span className="fp-card-name" {...(arabicName && locale === "en" ? { lang: "ar", dir: "rtl" } : {})}>
              {name}
            </span>
            <span className="fp-card-row label num">
              {count}
              <Arrow />
            </span>
          </div>
        </div>
      </Link>

      {mode === "index" && (
        <div className="fp-after">
          <Link href={`/projects/${p.slug}`} className="btn btn-line">
            {projects.openGallery[locale]}
            <Arrow />
          </Link>
        </div>
      )}
    </article>
  );
}
