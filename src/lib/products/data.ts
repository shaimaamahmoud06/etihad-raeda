import { cacheLife } from "next/cache";
import coverPicks from "@/content/products/category-covers.json";
import {
  fallbackCatalogue,
  fetchAllProducts,
  fetchCategories,
  fetchProductDetail,
  type ApiCategory,
  type ApiProduct,
} from "@/lib/raeda-api";
import type { Category, CategoryCover, Product, ProductCard } from "./types";

/* Server only (it reads the whole catalogue). The product data layer: the only place that knows where products come from.
   Pages and components call getCategories(), getProducts(), getProductCards() and getProduct().

   Source: the Etihad Raeda catalogue API on Libyan Spider (RAEDA_API_BASE_URL,
   default https://api.raeda.ly), fetched server-side with retry/gzip/pagination
   in lib/raeda-api.ts. If the API is unreachable or returns something unusable,
   the committed snapshot src/content/products/fallback-catalogue.json is used,
   so the page is never blank. Regenerate that snapshot after catalogue changes
   (api-staging tools/build_seed.py or bin/generate-fallback.php) and commit it.
   No Supabase, and no price/monetary fields anywhere. */

type Catalogue = { categories: Category[]; products: Product[] };
type Loaded = Catalogue & { source: "api" | "fallback" };

/** Card picture: a pre-made thumbnail for imported items, the main picture for anything added later. */
const thumbOf = (p: ApiProduct) =>
  p.legacy_id != null ? `/products/thumbs/${p.legacy_id}.webp` : (p.cover_image_url ?? "");

const imageUrls = (p: ApiProduct): string[] => {
  const urls = (p.images ?? []).map((img) => (typeof img === "string" ? img : img.url));
  if (p.cover_image_url && !urls.includes(p.cover_image_url)) urls.unshift(p.cover_image_url);
  return urls;
};

function mapCatalogue(apiCategories: ApiCategory[], apiProducts: ApiProduct[]): Catalogue {
  const cats = [...apiCategories].sort((a, b) => a.sort_order - b.sort_order);
  const catBySlug = new Map<string, Category>(
    cats.map((c) => [c.slug, { slug: c.slug, name: { ar: c.name_ar, en: c.name_en }, count: 0, cover: null }]),
  );
  const catOrder = new Map(cats.map((c, i) => [c.slug, i]));
  const slugOf = (p: ApiProduct) => p.category?.slug ?? p.category_slug ?? "";

  const products: Product[] = [];
  // Grouped by category (in the categories' order), then each product's own order, so "All"
  // reads as the categories one after another. The API list already arrives in this order;
  // the fallback snapshot is sorted the same way here.
  const ordered = [...apiProducts].sort(
    (a, b) =>
      (catOrder.get(slugOf(a)) ?? Infinity) - (catOrder.get(slugOf(b)) ?? Infinity) ||
      (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
  for (const p of ordered) {
    const category = catBySlug.get(slugOf(p));
    if (!category || !p.cover_image_url) continue;
    category.count++;
    const alt = `${p.name_en} — ${category.name.en}`;
    products.push({
      slug: p.slug,
      name: p.name_en,
      nameAr: p.name_ar,
      code: p.code,
      origin: p.origin ?? null,
      category,
      thumbUrl: thumbOf(p),
      imageUrl: p.cover_image_url,
      alt,
      featured: p.is_featured,
      description: { en: p.description_en ?? null, ar: p.description_ar ?? null },
      images: imageUrls(p).map((url) => ({ url, alt })),
    });
  }
  if (products.length === 0) throw new Error("no products mapped");

  // Covers: only a product that is published and really in that category.
  const picks = coverPicks as Record<string, { legacy_id?: number; fit?: string } | string>;
  for (const category of catBySlug.values()) {
    const pick = picks[category.slug];
    if (typeof pick !== "object" || pick.legacy_id == null) continue;
    const row = apiProducts.find((r) => r.legacy_id === pick.legacy_id);
    const product = row && products.find((x) => x.slug === row.slug);
    if (!product || product.category !== category) continue;
    const cover: CategoryCover = {
      url: `/products/covers/${category.slug}.webp`,
      productName: product.name,
      fit: pick.fit === "contain" ? "contain" : "cover",
    };
    category.cover = cover;
  }
  return { categories: [...catBySlug.values()], products };
}

async function loadCatalogue(): Promise<Loaded> {
  "use cache";
  cacheLife("minutes");
  try {
    const [categories, products] = await Promise.all([fetchCategories(), fetchAllProducts()]);
    return { ...mapCatalogue(categories, products), source: "api" };
  } catch (e) {
    console.error("[products] Raeda API unreachable, using the fallback snapshot:", e);
    return {
      ...mapCatalogue(fallbackCatalogue.categories, fallbackCatalogue.products),
      source: "fallback",
    };
  }
}

async function loadProductDetail(slug: string): Promise<ApiProduct> {
  "use cache";
  cacheLife("minutes");
  return fetchProductDetail(slug);
}

export async function getCategories(): Promise<Category[]> {
  return (await loadCatalogue()).categories;
}

/** List shape: from the API this carries cover images only (no descriptions/galleries);
    getProduct(slug) is the full detail. From the fallback snapshot it is already full. */
export async function getProducts(): Promise<Product[]> {
  return (await loadCatalogue()).products;
}

export async function getProductCards(): Promise<ProductCard[]> {
  return (await getProducts()).map((p) => ({
    slug: p.slug,
    name: p.name,
    code: p.code,
    origin: p.origin,
    thumbUrl: p.thumbUrl,
    alt: p.alt,
    categorySlug: p.category.slug,
  }));
}

export async function getProduct(slug: string): Promise<Product | null> {
  const { products, source } = await loadCatalogue();
  const base = products.find((p) => p.slug === slug);
  if (!base) return null; // Unknown/unpublished in the live list: never resurrect from fallback.
  if (source === "fallback") return base;
  try {
    const detail = await loadProductDetail(slug);
    const urls = imageUrls(detail);
    return {
      ...base,
      name: detail.name_en,
      nameAr: detail.name_ar,
      code: detail.code,
      // Explicit null from the API wins, so an admin clearing the origin shows at once.
      origin: detail.origin !== undefined ? detail.origin : base.origin,
      featured: detail.is_featured,
      description: { en: detail.description_en ?? null, ar: detail.description_ar ?? null },
      imageUrl: detail.cover_image_url ?? base.imageUrl,
      images: (urls.length ? urls : [base.imageUrl]).map((url) => ({ url, alt: base.alt })),
    };
  } catch (e) {
    console.error(`[products] detail for ${slug} unreachable, serving list shape:`, e);
    return base;
  }
}

/** The featured product (the page's hero chair), if one is marked. */
export async function getFeaturedProduct(): Promise<Product | null> {
  return (await getProducts()).find((p) => p.featured) ?? null;
}
