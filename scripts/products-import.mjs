/* The product catalogue: from the old site's public data to our three tables.

   Reads https://sys.raeda.ly/api/categories and /api/products, turns them into rows for the
   categories, products and product_images tables (supabase/migrations/), checks the counts,
   and writes:
     src/content/products/catalogue.json    the seed rows the site reads today (one row per
                                            category, product and image; same column names as SQL)
     public/products/thumbs/<legacy_id>.webp card thumbnails (fit inside 560 × 560, never enlarged)
     public/products/hero.webp               the page's hero chair (HERO below)

   npm run products                 fetch, check, write the seed, make missing thumbnails
   npm run products -- --thumbs=all remake every thumbnail
   npm run products -- --check      also check that every gallery image answers (HEAD, 1,640 requests)
   npm run products -- --supabase   also write the same rows into Supabase (needs SUPABASE_URL and
                                    SUPABASE_SERVICE_ROLE_KEY in the environment; never in the site)

   Re-importing never duplicates: products match on legacy_id, categories on slug, images on
   (product_id, image_url). In Supabase, columns an admin edits (Arabic names and descriptions,
   alt text, publish/feature switches, order) are written only when a row is first created.

   Prices in the source (dinar_price) are ignored on purpose: no prices anywhere on the site.

   Gentle: two sharp threads, four downloads at a time. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, "..");
const args = new Set(process.argv.slice(2));

const API = "https://sys.raeda.ly/api";
/** The chair at the top of /products: THRONE (legacy id 206), its gallery image 1272, a single
    chair cut out on a transparent background, straight from the catalogue. The catalogue's
    single-chair cut-outs are all small (about 224 × 414 once trimmed), so it is shown at that size. */
const HERO = { legacy_id: 206, image_id: 1272 };

/* Categories, by their id in the old system. The source misspells id 10 (Workstations) and writes
   two names in lower case; these are the names we use. `count` is what the import must find. */
const CATEGORIES = {
  1: { en: "Executive Offices", ar: "المكاتب التنفيذية", count: 23 },
  2: { en: "Head of Department Offices", ar: "مكاتب رؤساء الأقسام", count: 14 },
  3: { en: "Staff Offices", ar: "مكاتب الموظفين", count: 9 },
  4: { en: "Chairs", ar: "الكراسي", count: 123 },
  5: { en: "Sofas", ar: "الكنب", count: 106 },
  6: { en: "Waiting Area", ar: "منطقة الانتظار", count: 20 },
  7: { en: "Meeting Tables", ar: "طاولات الاجتماعات", count: 14 },
  9: { en: "Storage Units", ar: "وحدات التخزين", count: 3 },
  10: { en: "Workstations", ar: "محطات العمل", count: 9 },
  11: { en: "Presidential Office", ar: "المكتب الرئاسي", count: 12 },
  12: { en: "Counters", ar: "الكاونترات", count: 4 },
  13: { en: "Carpet Tiles", ar: "بلاط السجاد", count: 12 },
};
const EXPECTED = { categories: 12, products: 349, images: 1640, withDescription: 315, withCode: 114 };

sharp.concurrency(2);
sharp.cache(false);

const cacheDir = path.join(os.tmpdir(), "raeda-products-cache");
fs.mkdirSync(path.join(cacheDir, "img"), { recursive: true });

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

const clean = (s) => (typeof s === "string" ? s.replace(/\r\n/g, "\n").trim() : "");
const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/* ───────────── 1. Fetch ───────────── */

const [srcCategories, srcProducts] = await Promise.all([getJson(`${API}/categories`), getJson(`${API}/products`)]);

/* ───────────── 2. Rows ───────────── */

const categories = [...srcCategories]
  .sort((a, b) => a.id - b.id)
  .map((c, i) => {
    const known = CATEGORIES[c.id];
    if (!known) throw new Error(`Unknown category ${c.id} "${c.name}": add it to CATEGORIES.`);
    return {
      id: c.id,
      slug: slugify(known.en),
      name_en: known.en,
      name_ar: known.ar,
      sort_order: (i + 1) * 10,
      is_published: true,
    };
  });
const categoryById = new Map(categories.map((c) => [c.id, c]));

const products = [];
const productImages = [];
srcProducts.forEach((p, i) => {
  const category = categoryById.get(Number(p.category_id));
  if (!category) throw new Error(`Product ${p.id} has unknown category ${p.category_id}.`);
  const name = clean(p.title);
  const code = clean(p.code) || null;
  products.push({
    id: p.id,
    legacy_id: p.id,
    slug: `${slugify(name) || "item"}-${p.id}`,
    category_id: category.id,
    name_en: name,
    name_ar: null,
    code,
    description_en: clean(p.desc) || null,
    description_ar: null,
    main_image_url: p.img,
    alt_text: `${name} — ${category.name_en}`,
    sort_order: (i + 1) * 10,
    is_published: true,
    is_featured: p.id === HERO.legacy_id,
    created_at: p.created_at,
    updated_at: p.created_at,
  });
  (p.images ?? []).forEach((img, j) => {
    productImages.push({
      id: img.id,
      product_id: p.id,
      image_url: img.image,
      alt_text: `${name} — ${j + 2}`,
      sort_order: (j + 1) * 10,
    });
  });
});

/* ───────────── 3. Check ───────────── */

const problems = [];
const expect = (label, got, want) => {
  const ok = got === want;
  console.log(`${ok ? "ok " : "NO "} ${label}: ${got}${ok ? "" : ` (expected ${want})`}`);
  if (!ok) problems.push(label);
};
expect("categories", categories.length, EXPECTED.categories);
expect("products", products.length, EXPECTED.products);
expect("gallery images", productImages.length, EXPECTED.images);
expect("with a description", products.filter((p) => p.description_en).length, EXPECTED.withDescription);
expect("with a code", products.filter((p) => p.code).length, EXPECTED.withCode);
expect("with a main image", products.filter((p) => p.main_image_url).length, EXPECTED.products);
for (const c of categories) {
  expect(`  ${c.name_en}`, products.filter((p) => p.category_id === c.id).length, CATEGORIES[c.id].count);
}
expect("unique slugs", new Set(products.map((p) => p.slug)).size, products.length);
const seedText = JSON.stringify({ categories, products, productImages });
// A source spelling we corrected (id 10's typo) must not leak into the rows.
for (const c of srcCategories) {
  const ours = CATEGORIES[c.id].en;
  if (c.name.toLowerCase() !== ours.toLowerCase() && seedText.toLowerCase().includes(c.name.toLowerCase())) {
    problems.push(`source spelling "${c.name}" still present`);
  }
}
if (/price/i.test(seedText)) problems.push("a price field slipped into the rows");
if (problems.length) {
  console.error(`\nStopped: ${problems.join(", ")}. Nothing written.`);
  process.exit(1);
}

/* ───────────── 3b. Category fixes ─────────────
   Items the source files in the wrong category, found by checking every item's name, description
   and picture (12 Dec 2026). Applied after the count check above, so that check still compares
   with the source. Each move is by legacy id, with the evidence. In Supabase the category is a
   source field, so a re-import moves existing rows too. */
const MOVES = {
  202: { to: 6, why: "COFFEE TABLE (Pano), a lounge table, not storage; goes with the lounge and social-area pieces" },
  320: { to: 6, why: 'ADEL: the source description says "WAITING CHAIR"' },
  321: { to: 6, why: 'ADEL: the source description says "WAITING CHAIR"' },
  194: { to: 6, why: "ADEL: the same chair as 320 and 321 (same name, same picture), kept with them" },
};
for (const [id, move] of Object.entries(MOVES)) {
  const p = products.find((x) => x.legacy_id === Number(id));
  const to = categoryById.get(move.to);
  if (!p || !to) throw new Error(`Category fix for ${id}: product or category ${move.to} not found.`);
  if (p.category_id === to.id) continue; // the source has caught up
  console.log(`moved ${p.name_en} (${id}): ${categoryById.get(p.category_id).name_en} → ${to.name_en}`);
  p.category_id = to.id;
  p.alt_text = `${p.name_en} — ${to.name_en}`;
}

/* ───────────── 4. Seed file ───────────── */

const seedPath = path.join(site, "src", "content", "products", "catalogue.json");
fs.mkdirSync(path.dirname(seedPath), { recursive: true });
fs.writeFileSync(
  seedPath,
  JSON.stringify(
    {
      source: `${API}/products`,
      imported: new Date().toISOString().slice(0, 10),
      categories,
      products,
      product_images: productImages,
    },
    null,
    1,
  ) + "\n",
);
console.log(`\nwrote ${path.relative(site, seedPath)} (${(fs.statSync(seedPath).size / 1024).toFixed(0)} KB)`);

/* ───────────── 5. Thumbnails ───────────── */

async function download(url) {
  const file = path.join(cacheDir, "img", url.replace(/[^a-z0-9.]+/gi, "_").slice(-120));
  if (fs.existsSync(file)) return file;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch (e) {
      if (attempt >= 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}

async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await fn(items[next++]);
    }),
  );
}

const thumbDir = path.join(site, "public", "products", "thumbs");
fs.mkdirSync(thumbDir, { recursive: true });
const remake = args.has("--thumbs=all");
let made = 0;
let thumbBytes = 0;
await pool(products, 4, async (p) => {
  const out = path.join(thumbDir, `${p.legacy_id}.webp`);
  if (remake || !fs.existsSync(out)) {
    const src = await download(p.main_image_url);
    await sharp(src)
      .rotate()
      .resize({ width: 560, height: 560, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78, alphaQuality: 90, effort: 5 })
      .toFile(out);
    made++;
  }
  thumbBytes += fs.statSync(out).size;
});
// Thumbnails of products no longer in the catalogue.
const keep = new Set(products.map((p) => `${p.legacy_id}.webp`));
for (const f of fs.readdirSync(thumbDir)) if (!keep.has(f)) fs.rmSync(path.join(thumbDir, f));
console.log(`thumbnails: ${made} made, ${products.length} in all, ${(thumbBytes / 1048576).toFixed(2)} MB`);

const hero = products.find((p) => p.legacy_id === HERO.legacy_id);
const heroImage = productImages.find((i) => i.id === HERO.image_id && i.product_id === HERO.legacy_id);
if (hero && heroImage) {
  const info = await sharp(await download(heroImage.image_url))
    .rotate()
    .trim({ threshold: 1 })
    .resize({ width: 1100, height: 1100, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 92, effort: 6 })
    .toFile(path.join(site, "public", "products", "hero.webp"));
  console.log(`hero: ${hero.name_en}, ${info.width}×${info.height}, ${(info.size / 1024).toFixed(0)} KB`);
}

/* ───────────── 6. Optional: every gallery image answers ───────────── */

if (args.has("--check")) {
  const urls = [...products.map((p) => p.main_image_url), ...productImages.map((i) => i.image_url)];
  const broken = [];
  await pool(urls, 6, async (u) => {
    try {
      const res = await fetch(u, { method: "HEAD" });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !type.startsWith("image/")) broken.push(`${res.status} ${type} ${u}`);
    } catch (e) {
      broken.push(`${e.message} ${u}`);
    }
  });
  console.log(`images checked: ${urls.length}, broken: ${broken.length}`);
  for (const b of broken) console.log(`  ${b}`);
}

/* ───────────── 7. Optional: Supabase ───────────── */

if (args.has("--supabase")) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("--supabase needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.");
    process.exit(1);
  }
  const rest = async (pathAndQuery, init = {}) => {
    const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
      ...init,
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        prefer: "return=representation,resolution=merge-duplicates",
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`${pathAndQuery}: HTTP ${res.status} ${await res.text()}`);
    return res.json();
  };
  const chunks = (rows, n = 200) => Array.from({ length: Math.ceil(rows.length / n) }, (_, i) => rows.slice(i * n, i * n + n));

  // Categories: match on slug. Supabase gives its own ids; map ours to theirs.
  const existingCats = new Set((await rest("categories?select=slug")).map((r) => r.slug));
  const catRows = categories.map(({ id: _id, ...c }) =>
    existingCats.has(c.slug) ? { slug: c.slug, name_en: c.name_en } : c,
  );
  const savedCats = [];
  for (const group of [catRows.filter((r) => "name_ar" in r), catRows.filter((r) => !("name_ar" in r))]) {
    if (group.length) savedCats.push(...(await rest("categories?on_conflict=slug", { method: "POST", body: JSON.stringify(group) })));
  }
  const catId = new Map(savedCats.map((r) => [r.slug, r.id]));

  // Products: match on legacy_id. Source fields always update; admin fields only on first insert.
  const existing = new Set((await rest("products?select=legacy_id")).map((r) => r.legacy_id));
  const toRow = ({ id: _id, created_at: _c, updated_at: _u, ...p }) => {
    const slug = categoryById.get(p.category_id).slug;
    const row = { ...p, category_id: catId.get(slug) };
    if (!existing.has(p.legacy_id)) return row;
    const { legacy_id, category_id, name_en, code, description_en, main_image_url } = row;
    return { legacy_id, category_id, name_en, code, description_en, main_image_url };
  };
  const productId = new Map();
  for (const isNew of [true, false]) {
    const rows = products.filter((p) => existing.has(p.legacy_id) !== isNew).map(toRow);
    for (const part of chunks(rows)) {
      const saved = await rest("products?on_conflict=legacy_id", { method: "POST", body: JSON.stringify(part) });
      for (const r of saved) productId.set(r.legacy_id, r.id);
    }
  }

  // Images: match on (product_id, image_url); alt text and order only on first insert.
  const imgRows = productImages.map(({ id: _id, product_id, image_url, alt_text, sort_order }) => ({
    product_id: productId.get(product_id),
    image_url,
    alt_text,
    sort_order,
  }));
  let saved = 0;
  for (const part of chunks(imgRows, 500)) {
    saved += (
      await rest("product_images?on_conflict=product_id,image_url", {
        method: "POST",
        headers: { prefer: "return=representation,resolution=ignore-duplicates" },
        body: JSON.stringify(part),
      })
    ).length;
  }
  console.log(`supabase: ${savedCats.length} categories, ${productId.size} products, ${saved} new images`);
}
