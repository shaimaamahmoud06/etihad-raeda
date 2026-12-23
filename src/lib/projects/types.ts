import type { ProjectName } from "@/content/pages/projects";
import type { Locale } from "@/content/types";

/** One project photo as the site shows it. `thumb` is a ~900 px version, when there is one. */
export type ProjectPhoto = { src: string; thumb?: string; alt: { ar?: string; en?: string } };

export type ProjectView = {
  /** The web address: /projects/<slug>. */
  slug: string;
  name: ProjectName;
  /** 1, 2 or 3: shown on the homepage in this order. */
  featured?: 1 | 2 | 3;
  /** The whole gallery in public order. The cover is always photos[0]. */
  photos: ProjectPhoto[];
  /** Which part of the cover stays in view when cropped; only known for the original covers. */
  coverFocus?: string;
};

/** The editor's alt text, or the project's name (with the photo's number, from the second photo on). */
export const photoAlt = (p: Pick<ProjectView, "photos">, i: number, locale: Locale, name: string) =>
  p.photos[i]?.alt[locale] || (i === 0 ? name : `${name} — ${i + 1}`);
