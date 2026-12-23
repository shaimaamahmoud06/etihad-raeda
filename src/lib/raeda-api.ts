import fallbackJson from "@/content/products/fallback-catalogue.json";
import type { ProductOrigin } from "@/lib/products/types";

/* Server only: the one place that talks to the Etihad Raeda catalogue API
   (Libyan Spider, api.raeda.ly). Pages/components never fetch it directly;
   they call lib/products/data.ts and lib/projects/data.ts, which map these
   payloads onto the site's existing types.

   Host quirks found live 18 Dec 2026: the lsapi host occasionally drops
   large/uncompressed responses and rare empty replies. So: gzip, per_page
   capped at 100, every GET retried (3 attempts, backoff), pages fetched
   one after another, and any failure falls back to the committed
   fallback-catalogue.json snapshot. The site never renders blank because
   the API hiccuped. There are no price/monetary fields anywhere. */

export type ApiCategory = {
  id?: number;
  legacy_id: number | null;
  slug: string;
  name_en: string;
  name_ar: string;
  image_url: string | null;
  sort_order: number;
  product_count?: number;
};

export type ApiProduct = {
  id?: number;
  legacy_id: number | null;
  slug: string;
  name_en: string;
  name_ar: string | null;
  code: string | null;
  /** Confirmed origin only; absent pre-migration / in the fallback snapshot, null = unknown. */
  origin?: ProductOrigin | null;
  origin_en?: string | null;
  origin_ar?: string | null;
  is_available?: boolean;
  is_featured: boolean;
  sort_order?: number;
  /** Live API list/detail shape. */
  category?: { id: number; slug: string; name_en: string; name_ar: string };
  /** Fallback snapshot shape. */
  category_slug?: string;
  cover_image_url: string | null;
  /** Detail + fallback only; list payloads omit descriptions. */
  description_en?: string | null;
  description_ar?: string | null;
  /** Detail: objects. Fallback: plain URLs. List: absent. */
  images?: ({ url: string; alt_en?: string | null; alt_ar?: string | null } | string)[];
};

export type ApiProjectImage = {
  id: number;
  url: string;
  /** ~900 px version; absent before the gallery migration. */
  thumb_url?: string | null;
  alt_en: string | null;
  alt_ar: string | null;
  is_cover: boolean;
  sort_order: number;
};

export type ApiProject = {
  id?: number;
  slug: string;
  name_ar: string;
  name_en: string | null;
  description_ar?: string | null;
  description_en?: string | null;
  location_ar?: string | null;
  location_en?: string | null;
  client_ar?: string | null;
  client_en?: string | null;
  sector_ar?: string | null;
  sector_en?: string | null;
  completed_year?: number | null;
  cover_image_url: string | null;
  is_featured: boolean;
  featured_order: number | null;
  sort_order: number;
  /** True once this project's whole gallery is in the database: `images` is then all there is. */
  gallery_managed?: boolean;
  images?: ApiProjectImage[];
};

export type FallbackCatalogue = {
  generated_at: string;
  source: string;
  categories: ApiCategory[];
  products: ApiProduct[];
};

export const fallbackCatalogue = fallbackJson as unknown as FallbackCatalogue;

const DEFAULT_BASE_URL = "https://api.raeda.ly";
const ATTEMPTS = 3;
const TIMEOUT_MS = 8000;
const PER_PAGE = 100; // API maximum; larger pages risk host truncation.
const MAX_PAGES = 50;

export function raedaApiBaseUrl(): string {
  const raw = (process.env.RAEDA_API_BASE_URL ?? DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
  const url = new URL(raw);
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !isLocal) throw new Error("RAEDA_API_BASE_URL must be https");
  return raw;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** GET JSON with gzip, timeout and 3 attempts (250ms, then 500ms backoff). */
async function getJson<T>(path: string, cache?: RequestCache): Promise<T> {
  const base = raedaApiBaseUrl();
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`${base}${path}`, {
        headers: { accept: "application/json", "accept-encoding": "gzip" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache,
      });
      if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
      const body = (await res.json()) as { data?: T; meta?: { total?: number } };
      if (body.data === undefined) throw new Error(`${path}: missing data`);
      return body as T;
    } catch (e) {
      lastError = e;
      if (attempt < ATTEMPTS) await sleep(250 * 2 ** (attempt - 1));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`${path}: failed`);
}

type ListResponse<T> = { data: T[]; meta?: { page: number; per_page: number; total: number } };

export async function fetchCategories(): Promise<ApiCategory[]> {
  const { data } = await getJson<ListResponse<ApiCategory>>("/api/categories");
  if (!Array.isArray(data) || data.length === 0) throw new Error("categories: empty");
  return [...data].sort((a, b) => a.sort_order - b.sort_order);
}

/** Every published product, paginated at per_page=100 until meta.total is covered. */
export async function fetchAllProducts(): Promise<ApiProduct[]> {
  const products: ApiProduct[] = [];
  let total = Infinity;
  for (let page = 1; page <= MAX_PAGES && products.length < total; page++) {
    const body = await getJson<ListResponse<ApiProduct>>(
      `/api/products?per_page=${PER_PAGE}&page=${page}`,
    );
    if (!Array.isArray(body.data)) throw new Error("products: not a list");
    total = body.meta?.total ?? body.data.length;
    products.push(...body.data);
    if (body.data.length === 0) break;
  }
  if (products.length === 0 || products.length < total) {
    throw new Error(`products: got ${products.length} of ${total}`);
  }
  return products;
}

export async function fetchProductDetail(slug: string): Promise<ApiProduct> {
  const { data } = await getJson<{ data: ApiProduct }>(
    `/api/products/${encodeURIComponent(slug)}`,
  );
  if (!data || data.slug !== slug) throw new Error(`product ${slug}: bad payload`);
  return data;
}

/** Published projects with their galleries, never from a cache. All or nothing: if any gallery
    is missing this throws, so a page never shows a half-loaded project. */
export async function fetchProjects(): Promise<ApiProject[]> {
  const { data } = await getJson<ListResponse<ApiProject>>("/api/projects?include=images", "no-store");
  if (!Array.isArray(data) || data.length === 0) throw new Error("projects: empty");
  // An API from before the gallery update ignores ?include=images: ask for each project.
  return Promise.all(
    data.map(async (p) => {
      if (Array.isArray(p.images)) return p;
      const detail = (await getJson<{ data: ApiProject }>(`/api/projects/${encodeURIComponent(p.slug)}`, "no-store")).data;
      if (!Array.isArray(detail.images)) throw new Error(`project ${p.slug}: no images list`);
      return detail;
    }),
  );
}
