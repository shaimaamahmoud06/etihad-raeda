import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { allProjects, nameIn, nameIsArabic, projects } from "@/content/pages/projects";
import { findProjectBySlug } from "@/lib/projects/data";
import type { Locale } from "@/content/types";
import { fill, localePath, twoDigit } from "@/lib/format";
import { ChapterShell } from "@/components/chapters/ChapterShell";
import { Gallery } from "@/components/projects/Gallery";
import { Arrow } from "@/components/ui/Arrow";

/* /projects/<slug>: one project's gallery. Data: lib/projects/data.ts (API/fallback)
   merged onto src/content/pages/projects.ts photos.
   Every slug is prerendered (both languages); unknown ones are a 404. */
export const instant = false;

export function generateStaticParams() {
  return allProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/projects/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await findProjectBySlug(slug);
  if (!p || !hasLocale(routing.locales, locale)) return {};
  const l = locale as Locale;
  return {
    title: `${nameIn(p, l)} · ${projects.title[l]}`,
    alternates: {
      canonical: localePath(`/projects/${slug}`, l),
      languages: { ar: `/projects/${slug}`, en: `/en/projects/${slug}`, "x-default": `/projects/${slug}` },
    },
  };
}

export default async function ProjectGalleryPage({ params }: PageProps<"/[locale]/projects/[slug]">) {
  const { locale, slug } = await params;
  const p = await findProjectBySlug(slug);
  if (!p || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const name = nameIn(p, l);
  const arabicName = nameIsArabic(p, l) && l === "en";
  const lb = projects.lightbox;

  return (
    <ChapterShell name="projects" tone="stone" labelledBy="gallery-title" depth={false}>
      <div className="chapter-pad pt-[calc(var(--header-h)+3.5rem)]">
        <div className="shell">
          <Link href={{ pathname: "/projects", hash: p.slug }} className="gl-back label">
            <Arrow back />
            {projects.back[l]}
          </Link>

          <header className="gl-head">
            {p.featured && (
              <span className="fp-accent ltr" lang="en" dir="ltr">
                {p.name.en && l === "ar" ? p.name.en : fill(projects.accent[l], { n: twoDigit(p.featured, l) })}
              </span>
            )}
            <h1 id="gallery-title" className="gl-title display" {...(arabicName ? { lang: "ar", dir: "rtl" } : {})}>
              {name}
            </h1>
            <span className="label num text-fg/65">{fill(projects.photoCount[l], { n: p.count })}</span>
          </header>

          <Gallery
            slug={p.slug}
            photos={p.photos}
            name={name}
            focus={p.cover === p.photos[0] ? p.coverFocus : undefined}
            locale={l}
            words={{ close: lb.close[l], prev: lb.prev[l], next: lb.next[l], position: lb.position[l], open: lb.open[l] }}
          />

          <div className="mt-20 flex justify-center lg:mt-28">
            <Link href={{ pathname: "/projects", hash: p.slug }} className="btn btn-line">
              <Arrow back />
              {projects.back[l]}
            </Link>
          </div>
        </div>
      </div>
    </ChapterShell>
  );
}
