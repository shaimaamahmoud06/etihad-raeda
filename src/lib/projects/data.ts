import { cacheLife } from "next/cache";
import { projectList, type ProjectView } from "@/content/pages/projects";
import { fallbackCatalogue, fetchProjects, type ApiProject } from "@/lib/raeda-api";

/* Server only. The project data layer, mirroring lib/products/data.ts.
   Pages and the homepage call getAllProjects() / getFeaturedProjects() /
   getOtherProjects() / findProjectBySlug() instead of the static lists in
   content/pages/projects.ts.

   Source: the Etihad Raeda catalogue API (RAEDA_API_BASE_URL, default
   https://api.raeda.ly) for which projects are published, their names and
   the featured order; fallback-catalogue.json if the API is unreachable.
   Photos still come from the local projectList entries (public/projects/
   <site-slug>/ WebP files): the API has no project images yet, so an API
   project with no local photo entry is skipped with a warning rather than
   rendered with a broken cover. Add its photos + a slug mapping below to
   publish it. Site slugs (URLs) are unchanged; API slugs never reach URLs. */

/** API slug -> site slug (the URL + public/projects/ folder name). */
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

function mapProjects(apiProjects: ApiProject[]): ProjectView[] {
  const localBySlug = new Map(projectList.map((p) => [p.slug, p]));
  const ordered = [...apiProjects].sort(
    (a, b) =>
      Number(b.is_featured) - Number(a.is_featured) ||
      (a.featured_order ?? Infinity) - (b.featured_order ?? Infinity) ||
      a.sort_order - b.sort_order,
  );
  const views: ProjectView[] = [];
  for (const api of ordered) {
    const siteSlug = SITE_SLUG_BY_API_SLUG[api.slug] ?? api.slug;
    const local = localBySlug.get(siteSlug);
    if (!local) {
      console.warn(
        `[projects] API project "${api.slug}" has no local photos entry; skipped until photos are added.`,
      );
      continue;
    }
    const featured =
      api.is_featured && api.featured_order != null && api.featured_order >= 1 && api.featured_order <= 3
        ? (api.featured_order as 1 | 2 | 3)
        : undefined;
    views.push({
      ...local,
      // Names come from the API (the admin-editable source of truth). Note the
      // featured Arabic spellings there drop the hamza (المدينة الادارية).
      name: { ar: api.name_ar, ...(api.name_en ? { en: api.name_en } : {}) },
      featured,
      count: local.photos.length,
    });
  }
  if (views.length === 0) throw new Error("no projects mapped");
  return views;
}

async function loadProjects(): Promise<ProjectView[]> {
  "use cache";
  cacheLife("minutes");
  try {
    return mapProjects(await fetchProjects());
  } catch (e) {
    console.error("[projects] Raeda API unreachable, using the fallback snapshot:", e);
    return mapProjects(fallbackCatalogue.projects);
  }
}

/** Featured first (by featured_order), then the rest in API sort order. */
export async function getAllProjects(): Promise<ProjectView[]> {
  return loadProjects();
}

export async function getFeaturedProjects(): Promise<ProjectView[]> {
  return (await loadProjects()).filter((p) => p.featured);
}

export async function getOtherProjects(): Promise<ProjectView[]> {
  return (await loadProjects()).filter((p) => !p.featured);
}

export async function findProjectBySlug(slug: string): Promise<ProjectView | null> {
  return (await loadProjects()).find((p) => p.slug === slug) ?? null;
}
