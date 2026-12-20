/* The one product shape the site uses, whatever the source (seed file today, Supabase later).
   Rows from the database (snake_case, see supabase/migrations/) become these in lib/products/data.ts. */

/** Where a product was made, when the client has confirmed it. Null = unknown, never guessed. */
export type ProductOrigin = "italian" | "dutch" | "turkish" | "chinese";

/** The three tables, as rows. The seed file and Supabase both give exactly this. */
export type CatalogueRows = {
  categories: {
    id: number;
    slug: string;
    name_en: string;
    name_ar: string;
    sort_order: number;
    is_published: boolean;
  }[];
  products: {
    id: number;
    legacy_id: number | null;
    slug: string;
    category_id: number;
    name_en: string;
    name_ar: string | null;
    code: string | null;
    origin?: ProductOrigin | null;
    description_en: string | null;
    description_ar: string | null;
    main_image_url: string;
    alt_text: string | null;
    sort_order: number;
    is_published: boolean;
    is_featured: boolean;
  }[];
  product_images: {
    id: number;
    product_id: number;
    image_url: string;
    alt_text: string | null;
    sort_order: number;
  }[];
};

export type Category = {
  slug: string;
  name: { ar: string; en: string };
  /** Published products in it. */
  count: number;
  /** A picture of a real product in it (content/products/category-covers.json, npm run products:covers). */
  cover: CategoryCover | null;
};

export type CategoryCover = {
  url: string;
  /** The product shown, by name, for the alt text. */
  productName: string;
  /** cover: a photo cropped to 4:3. contain: a cut-out on white, shown whole. */
  fit: "cover" | "contain";
};

export type ProductImage = { url: string; alt: string };

export type Product = {
  slug: string;
  /** Item names are English, exactly as in the catalogue. `nameAr` is filled only by an admin. */
  name: string;
  nameAr: string | null;
  code: string | null;
  /** Confirmed origin only; null = unknown and shown nowhere. */
  origin: ProductOrigin | null;
  category: Category;
  /** Small, fixed-size picture for cards. */
  thumbUrl: string;
  /** Full main picture, first in the gallery. */
  imageUrl: string;
  alt: string;
  featured: boolean;
  description: { en: string | null; ar: string | null };
  /** Main picture first, then the gallery. */
  images: ProductImage[];
};

/** What a card needs; the grid gets only this, the detail view fetches the full Product. */
export type ProductCard = Pick<Product, "slug" | "name" | "code" | "origin" | "thumbUrl" | "alt"> & { categorySlug: string };
