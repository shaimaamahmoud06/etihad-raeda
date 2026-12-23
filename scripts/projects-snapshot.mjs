/* Saves the projects and their galleries, as the API gives them now, to
   src/content/projects/gallery-snapshot.json: what a brand-new server shows if the API is down
   before it ever answered. Runs before every build (npm "prebuild"); if the API does not answer,
   the committed snapshot stays and the build goes on. */
import { writeFile } from "node:fs/promises";

const base = (process.env.RAEDA_API_BASE_URL ?? "https://api.raeda.ly").trim().replace(/\/+$/, "");
const out = new URL("../src/content/projects/gallery-snapshot.json", import.meta.url);
const get = async (path) => {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return (await res.json()).data;
};
try {
  const list = await get("/api/projects?include=images");
  if (!Array.isArray(list) || list.length === 0) throw new Error("no projects");
  const projects = [];
  for (const p of list) projects.push(Array.isArray(p.images) ? p : await get(`/api/projects/${encodeURIComponent(p.slug)}`));
  await writeFile(out, `${JSON.stringify({ projects }, null, 1)}\n`);
  console.log(`Project snapshot: ${projects.length} projects, ${projects.reduce((n, p) => n + p.images.length, 0)} database images.`);
} catch (e) {
  console.warn(`Project snapshot not refreshed, keeping the committed one: ${e.message}`);
}
