import { cacheLife } from "next/cache";
import seed from "@/content/products/catalogue.json";
import coverPicks from "@/content/products/category-covers.json";
import { originFlags, productOrigins, type OriginKey } from "@/content/products/origins";
import type { CatalogueRows, Category, CategoryCover, Product, ProductCard } from "./types";

/* Server only (it reads the whole catalogue). The product data layer: the only place that knows where products come from.
   Pages and components call getCategories(), getProducts(), getProductCards() and getProduct().

   Today: the seed rows in src/content/products/catalogue.json (npm run products).
   Later: Supabase. Set SUPABASE_URL and SUPABASE_ANON_KEY (server environment, the public anon key;
   the service-role key never goes here) and the rows are read from its REST API instead. RLS
   returns published rows only. If Supabase is slow or unreachable, the seed rows are used, so the
   page is never blank. Nothing else changes: the rows have the same columns in both. */

const SUPABASE_TIMEOUT_MS = 4000;

async function fromSupabase(url: string, key: string): Promise<CatalogueRows> {
  const get = async <T>(table: string, query: string): Promise<T> => {
    const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`);
    return res.json() as Promise<T>;
  };
  const [categories, products, product_images] = await Promise.all([
    get<CatalogueRows["categories"]>("categories", "select=*&order=sort_order"),
    get<CatalogueRows["products"]>("products", "select=*&order=sort_order"),
    get<CatalogueRows["product_images"]>("product_images", "select=*&order=sort_order&limit=10000"),
  ]);
  if (!products.length) throw new Error("no products");
  return { categories, products, product_images };
}

async function loadRows(): Promise<{ rows: CatalogueRows; source: "supabase" | "seed" }> {
  "use cache";
  cacheLife("hours");
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      return { rows: await fromSupabase(url, key), source: "supabase" };
    } catch (e) {
      console.error("[products] Supabase unreachable, using the seed data:", e);
    }
  }
  return { rows: seed as CatalogueRows, source: "seed" };
}

/** Card picture: a pre-made thumbnail for imported items, the main picture for anything added later. */
const thumbOf = (p: CatalogueRows["products"][number]) =>
  p.legacy_id != null ? `/products/thumbs/${p.legacy_id}.webp` : p.main_image_url;

/** Origin: listed in content/products/origins.ts (by legacy id or slug), else a flag in the name. */
const listedOrigin = new Map<number | string, OriginKey>(
  (Object.entries(productOrigins) as [OriginKey, (number | string)[]][]).flatMap(([key, ids]) => ids.map((id) => [id, key] as const)),
);
const FLAG = /\p{Regional_Indicator}{2}/gu;
function originOf(p: CatalogueRows["products"][number]): OriginKey | null {
  const listed = (p.legacy_id != null ? listedOrigin.get(p.legacy_id) : undefined) ?? listedOrigin.get(p.slug);
  if (listed) return listed;
  for (const flag of p.name_en.match(FLAG) ?? []) if (originFlags[flag]) return originFlags[flag];
  return null;
}

type Catalogue = { categories: Category[]; products: Product[] };

async function catalogue(): Promise<Catalogue> {
  const { rows } = await loadRows();
  const cats = rows.categories.filter((c) => c.is_published).sort((a, b) => a.sort_order - b.sort_order);
  const catById = new Map<number, Category>(
    cats.map((c) => [c.id, { slug: c.slug, name: { ar: c.name_ar, en: c.name_en }, count: 0, cover: null }]),
  );
  const catOrder = new Map(cats.map((c, i) => [c.id, i]));

  const gallery = new Map<number, CatalogueRows["product_images"]>();
  for (const img of rows.product_images) {
    const list = gallery.get(img.product_id) ?? [];
    list.push(img);
    gallery.set(img.product_id, list);
  }

  const products: Product[] = [];
  // Grouped by category (in the categories' order), then each product's own order, so "All"
  // reads as the categories one after another.
  const ordered = [...rows.products].sort(
    (a, b) =>
      (catOrder.get(a.category_id) ?? Infinity) - (catOrder.get(b.category_id) ?? Infinity) || a.sort_order - b.sort_order,
  );
  for (const p of ordered) {
    const category = catById.get(p.category_id);
    if (!p.is_published || !category) continue;
    category.count++;
    const alt = p.alt_text || `${p.name_en} — ${category.name.en}`;
    products.push({
      slug: p.slug,
      name: p.name_en,
      nameAr: p.name_ar,
      code: p.code,
      category,
      thumbUrl: thumbOf(p),
      imageUrl: p.main_image_url,
      alt,
      featured: p.is_featured,
      origin: originOf(p),
      description: { en: p.description_en, ar: p.description_ar },
      images: [
        { url: p.main_image_url, alt },
        ...(gallery.get(p.id) ?? [])
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((g) => ({ url: g.image_url, alt: g.alt_text || alt })),
      ],
    });
  }
  // Covers: only a product that is published and really in that category.
  const picks = coverPicks as Record<string, { legacy_id?: number; fit?: string } | string>;
  for (const category of catById.values()) {
    const pick = picks[category.slug];
    if (typeof pick !== "object" || pick.legacy_id == null) continue;
    const row = rows.products.find((r) => r.legacy_id === pick.legacy_id);
    const product = row && products.find((x) => x.slug === row.slug);
    if (!product || product.category !== category) continue;
    const cover: CategoryCover = {
      url: `/products/covers/${category.slug}.webp`,
      productName: product.name,
      fit: pick.fit === "contain" ? "contain" : "cover",
    };
    category.cover = cover;
  }
  return { categories: [...catById.values()], products };
}

export async function getCategories(): Promise<Category[]> {
  return (await catalogue()).categories;
}

export async function getProducts(): Promise<Product[]> {
  return (await catalogue()).products;
}

export async function getProductCards(): Promise<ProductCard[]> {
  return (await getProducts()).map((p) => ({
    slug: p.slug,
    name: p.name,
    code: p.code,
    thumbUrl: p.thumbUrl,
    alt: p.alt,
    categorySlug: p.category.slug,
    origin: p.origin,
  }));
}

export async function getProduct(slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

/** The featured product (the page's hero chair), if one is marked. */
export async function getFeaturedProduct(): Promise<Product | null> {
  return (await getProducts()).find((p) => p.featured) ?? null;
}
