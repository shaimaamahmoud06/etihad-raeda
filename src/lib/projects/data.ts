import { cache } from "react";
import { connection } from "next/server";
import snapshot from "@/content/projects/gallery-snapshot.json";
import { fetchProjects, type ApiProject } from "@/lib/raeda-api";
import { mapProjects } from "./gallery";
import { readLastGood, saveLastGood } from "./last-good";
import type { ProjectView } from "./types";

/* Server only. The project data layer: the homepage, /projects and the galleries all read this.

   Source: the Etihad Raeda API (the same list /admin edits), read on every visit, so a saved
   change shows on the next refresh. Only if the API cannot be reached: the last answer it gave
   (last-good.ts), and on a server that never had one, the snapshot taken at build time
   (scripts/projects-snapshot.mjs). How photos are chosen: gallery.ts. */

/** One read per page view, shared by everything on the page. */
const loadProjects = cache(async (): Promise<ProjectView[]> => {
  await connection();
  try {
    const api = await fetchProjects();
    await saveLastGood(api);
    return mapProjects(api);
  } catch (e) {
    const kept = await readLastGood();
    console.error(`[projects] Raeda API unreachable, using ${kept ? "its last answer" : "the build snapshot"}:`, e);
    return mapProjects(kept ?? (snapshot.projects as ApiProject[]));
  }
});

export const getFeaturedProjects = async () => (await loadProjects()).filter((p) => p.featured);
export const getOtherProjects = async () => (await loadProjects()).filter((p) => !p.featured);
export const findProjectBySlug = async (slug: string) => (await loadProjects()).find((p) => p.slug === slug) ?? null;
