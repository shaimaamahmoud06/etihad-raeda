/* Makes the project photos the website serves, from the client's originals.
   Reads the photo lists in src/content/pages/projects.ts and writes, for each photo,
   public/projects/<slug>/<id>-sm.webp (900 px wide) and <id>-lg.webp (2048 px wide, never enlarged).
   Originals and zips are never copied. Files that already exist are skipped; pass --force to redo.

   npm run photos                      (originals in ~/Desktop/Raeda Website Photos)
   PHOTOS_DIR="/path/to/folder" npm run photos

   Gentle on a 16 GB laptop: two threads, one photo at a time. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "..");
const root = process.env.PHOTOS_DIR ?? path.join(os.homedir(), "Desktop", "Raeda Website Photos");
const force = process.argv.includes("--force");

const { projectList, PHOTO_WIDTH } = await import(path.join(site, "src/content/pages/projects.ts"));

sharp.concurrency(2);
sharp.cache(false);

const nfc = (s) => s.normalize("NFC");

/** Every non-empty JPEG under a folder (recursively), by NFC base name. Zips are ignored. */
function index(folder) {
  const out = new Map();
  const walk = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      const s = fs.statSync(p);
      if (s.isDirectory()) walk(p);
      else if (/\.jpe?g$/i.test(f) && s.size > 0 && !out.has(nfc(f).toLowerCase())) out.set(nfc(f).toLowerCase(), p);
    }
  };
  walk(folder);
  return out;
}

const folders = new Map(fs.readdirSync(root).map((d) => [nfc(d), path.join(root, d)]));
let made = 0, skipped = 0, bytes = 0;
const problems = [];

for (const p of projectList) {
  const folder = folders.get(nfc(p.sourceFolder));
  if (!folder) { problems.push(`${p.slug}: folder not found: ${p.sourceFolder}`); continue; }
  const files = index(folder);
  const outDir = path.join(site, "public", "projects", p.slug);
  fs.mkdirSync(outDir, { recursive: true });
  if (!p.photos.includes(p.cover)) problems.push(`${p.slug}: cover ${p.cover} is not in photos`);
  if (new Set(p.photos).size !== p.photos.length) problems.push(`${p.slug}: a photo is listed twice`);

  const wanted = new Set();
  for (const id of p.photos) {
    const name = nfc(p.sourceFiles?.[id] ?? `${id}.jpg`).toLowerCase();
    const src = files.get(name) ?? files.get(name.replace(/\.jpg$/, ".jpeg"));
    if (!src) { problems.push(`${p.slug}: no usable original for ${id}`); continue; }
    for (const size of ["sm", "lg"]) {
      const out = path.join(outDir, `${id.toLowerCase()}-${size}.webp`);
      wanted.add(path.basename(out));
      if (!force && fs.existsSync(out)) { skipped++; continue; }
      await sharp(src)
        .rotate()
        .resize({ width: PHOTO_WIDTH[size], withoutEnlargement: true })
        .webp({ quality: size === "sm" ? 70 : 74, effort: 5 })
        .toFile(out);
      made++;
    }
  }
  // Remove outputs no longer listed, so the folder holds only what the site uses.
  for (const f of fs.readdirSync(outDir)) if (!wanted.has(f)) fs.rmSync(path.join(outDir, f));
  for (const f of fs.readdirSync(outDir)) bytes += fs.statSync(path.join(outDir, f)).size;
  console.log(`${p.slug}: ${p.photos.length} photos`);
}

console.log(`\nMade ${made}, kept ${skipped}. public/projects is ${(bytes / 1e6).toFixed(1)} MB.`);
if (problems.length) {
  console.error("\nProblems:\n" + problems.map((x) => "  " + x).join("\n"));
  process.exitCode = 1;
}
