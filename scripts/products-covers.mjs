/* Category covers for /products: one picture per category, from a real product in it.
   Reads src/content/products/category-covers.json (which product, cover or contain) and the
   seed rows, and writes public/products/covers/<category-slug>.webp at 4:3, at most 800 × 600
   (never enlarged). Uses the import's download cache, else fetches the main picture.

   npm run products:covers

   Gentle: one sharp thread, one picture at a time. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seed = JSON.parse(fs.readFileSync(path.join(site, "src/content/products/catalogue.json"), "utf8"));
const covers = JSON.parse(fs.readFileSync(path.join(site, "src/content/products/category-covers.json"), "utf8"));
const outDir = path.join(site, "public", "products", "covers");
const cacheDir = path.join(os.tmpdir(), "raeda-products-cache", "img");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(cacheDir, { recursive: true });
sharp.concurrency(1);

async function source(url) {
  const file = path.join(cacheDir, url.replace(/[^a-z0-9.]+/gi, "_").slice(-120));
  if (!fs.existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

const W = 800;
const H = 600;
const problems = [];
for (const cat of seed.categories) {
  const pick = covers[cat.slug];
  if (!pick) {
    problems.push(`${cat.slug}: no cover chosen`);
    continue;
  }
  const p = seed.products.find((x) => x.legacy_id === pick.legacy_id);
  if (!p) {
    problems.push(`${cat.slug}: product ${pick.legacy_id} not in the catalogue`);
    continue;
  }
  if (p.category_id !== cat.id) problems.push(`${cat.slug}: product ${pick.legacy_id} (${p.name_en}) is not in this category`);
  const src = sharp(await source(p.main_image_url)).rotate();
  const { width = W, height = H } = await src.metadata();
  // Never enlarge: the largest 4:3 box the picture can fill (cover) or fit inside (contain).
  const scale = pick.fit === "cover" ? Math.min(1, width / W, height / H) : Math.min(1, Math.max(width / W, height / H));
  const w = Math.round(W * Math.max(scale, 0.6));
  const h = Math.round((w * 3) / 4);
  const out = path.join(outDir, `${cat.slug}.webp`);
  const info = await src
    .flatten({ background: "#ffffff" })
    .resize({ width: w, height: h, fit: pick.fit === "contain" ? "contain" : "cover", position: pick.position ?? "centre", background: "#ffffff" })
    .webp({ quality: 80, effort: 5 })
    .toFile(out);
  console.log(`${cat.slug}: ${p.name_en} (${p.legacy_id}), ${info.width}×${info.height}, ${(info.size / 1024).toFixed(0)} KB`);
}
if (problems.length) {
  console.error(`\nProblems:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
