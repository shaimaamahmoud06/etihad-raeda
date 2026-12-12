/* Makes the client logos the website serves, from the client's PNGs.
   Reads ~/Desktop/Raeda Website Photos/كل شعارات العملاء/<NN> <name>.png (the number is the id
   in src/content/pages/clients.ts), trims the transparent edges, and writes
   public/logos/<NN>.webp (at most 480 px wide and 240 px tall, never enlarged) and the trimmed
   shape of each into src/content/pages/client-logos.json.

   npm run logos
   LOGOS_DIR="/path/to/folder" npm run logos

   Gentle: two threads, one logo at a time. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "..");
const root = process.env.LOGOS_DIR ?? path.join(os.homedir(), "Desktop", "Raeda Website Photos", "كل شعارات العملاء");

sharp.concurrency(2);
sharp.cache(false);

const outDir = path.join(site, "public", "logos");
fs.mkdirSync(outDir, { recursive: true });
const sizes = {};
let bytes = 0;

for (const f of fs.readdirSync(root).sort()) {
  const m = f.normalize("NFC").match(/^(\d{2}) .+\.png$/i);
  if (!m || m[1] === "00") continue; // 00 is the client's preview sheet
  const id = m[1];
  const trimmed = await sharp(path.join(root, f)).ensureAlpha().trim({ threshold: 1 }).png().toBuffer();
  const out = path.join(outDir, `${id}.webp`);
  const info = await sharp(trimmed)
    .resize({ width: 480, height: 240, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(out);
  sizes[id] = [info.width, info.height];
  bytes += info.size;
}

fs.writeFileSync(path.join(site, "src/content/pages/client-logos.json"), JSON.stringify(sizes, null, 1) + "\n");
console.log(`${Object.keys(sizes).length} logos, ${(bytes / 1024).toFixed(0)} KB in all.`);
