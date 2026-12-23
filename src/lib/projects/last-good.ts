import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { ApiProject } from "@/lib/raeda-api";

/* The last answer the API gave, in memory and in a small file, for when it cannot be reached.
   Unlike a snapshot in the code it already has every edit made in the dashboard, so an outage
   does not bring back a removed photo. RAEDA_LAST_GOOD_FILE moves the file (a folder that
   survives restarts is best). */

const file = () => process.env.RAEDA_LAST_GOOD_FILE || join(tmpdir(), "etihad-raeda", "projects-last-good.json");
let memory: string | null = null;

export async function saveLastGood(projects: ApiProject[]): Promise<void> {
  const json = JSON.stringify(projects);
  if (json === memory) return;
  memory = json;
  try {
    const path = file();
    const part = `${path}.${process.pid}.${Date.now()}`;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(part, json, { mode: 0o600 });
    await rename(part, path);
  } catch (e) {
    console.warn("[projects] could not store the last good copy:", e);
  }
}

export async function readLastGood(): Promise<ApiProject[] | null> {
  try {
    const list: unknown = JSON.parse(memory ?? (await readFile(file(), "utf8")));
    return Array.isArray(list) && list.length > 0 ? (list as ApiProject[]) : null;
  } catch {
    return null;
  }
}
