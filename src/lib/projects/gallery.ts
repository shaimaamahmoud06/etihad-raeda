import { photoSrc, projectList, type ProjectEntry } from "@/content/pages/projects";
import type { ApiProject, ApiProjectImage } from "@/lib/raeda-api";
import type { ProjectPhoto, ProjectView } from "./types";

/* Turns an API project into what the pages show. Pure: no fetching.

   THE RULE: once the API says a project's gallery is managed (gallery_managed: true, set when its old
   photos were registered in the database), the API's list is the gallery. All of it, in that order,
   even if it is empty. The photos listed in content/pages/projects.ts are used only for a project
   that has not been migrated yet, exactly as the site did before. */

/** API slug -> site slug (the URL). Site slugs never change. */
const SITE_SLUG_BY_API_SLUG: Record<string, string> = {
  "al-madina-al-idariya": "administrative-city",
  "al-muttahida-lil-tayaran": "united-aviation",
  "mujamma-derna-al-idari": "derna-administrative-complex",
  "al-qabida-lil-ittisalat": "telecom-holding",
  "mabna-al-diyafa-al-madina-al-amniya": "security-city-hospitality",
  "qasr-al-wazir-al-madina-al-amniya": "security-city-minister-palace",
  "mabna-al-samaka-al-madina-al-amniya": "security-city-fish-building",
  "wizarat-al-kharijiya": "foreign-ministry",
  "baladiyat-al-zawiya": "zawiya-municipality",
  "jihaz-al-amn-al-aam": "public-security-agency",
};

const SITE = "https://www.raeda.ly";
const legacyBySlug = new Map(projectList.map((p) => [p.slug, p]));
/** Files that ship with this site: served from here, whatever domain it runs on. */
const bundled = new Set(
  projectList.flatMap((p) => p.photos.flatMap((id) => [photoSrc(p.slug, id, "lg"), photoSrc(p.slug, id, "sm")])),
);
const local = (url: string) => (url.startsWith(`${SITE}/`) && bundled.has(url.slice(SITE.length)) ? url.slice(SITE.length) : url);

const fromApi = (img: ApiProjectImage): ProjectPhoto => ({
  src: local(img.url),
  thumb: img.thumb_url ? local(img.thumb_url) : undefined,
  alt: { ar: img.alt_ar ?? undefined, en: img.alt_en ?? undefined },
});

const legacyPhotos = (p: ProjectEntry): ProjectPhoto[] =>
  p.photos.map((id) => ({ src: photoSrc(p.slug, id, "lg"), thumb: photoSrc(p.slug, id, "sm"), alt: {} }));

function photosOf(api: ApiProject, legacy: ProjectEntry | undefined): ProjectPhoto[] {
  const listed = [...(api.images ?? [])]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order || a.id - b.id)
    .map(fromApi);
  if (api.gallery_managed) return listed;

  // Not migrated yet: the database images, then the site's own photos that are not among them.
  const cover = api.cover_image_url ? local(api.cover_image_url) : null;
  if (cover && !listed.some((p) => p.src === cover)) listed.unshift({ src: cover, alt: {} });
  const own = legacy ? legacyPhotos(legacy) : [];
  const thumbs = new Map(own.map((p) => [p.src, p.thumb]));
  const seen = new Set(listed.map((p) => p.src));
  return [...listed.map((p) => ({ ...p, thumb: p.thumb ?? thumbs.get(p.src) })), ...own.filter((p) => !seen.has(p.src))];
}

/** Featured first (by featured_order), then the rest in API order. */
export function mapProjects(apiProjects: ApiProject[]): ProjectView[] {
  return [...apiProjects]
    .sort(
      (a, b) =>
        Number(b.is_featured) - Number(a.is_featured) ||
        (a.featured_order ?? Infinity) - (b.featured_order ?? Infinity) ||
        a.sort_order - b.sort_order,
    )
    .map((api) => {
      const slug = SITE_SLUG_BY_API_SLUG[api.slug] ?? api.slug;
      const legacy = legacyBySlug.get(slug);
      const photos = photosOf(api, legacy);
      const order = api.is_featured ? api.featured_order : null;
      return {
        slug,
        name: { ar: api.name_ar, ...(api.name_en ? { en: api.name_en } : {}) },
        featured: order === 1 || order === 2 || order === 3 ? order : undefined,
        photos,
        // The crop was chosen for the original cover photo; it means nothing for another one.
        coverFocus: legacy && photos[0]?.src === photoSrc(slug, legacy.cover, "lg") ? legacy.coverFocus : undefined,
      };
    });
}
