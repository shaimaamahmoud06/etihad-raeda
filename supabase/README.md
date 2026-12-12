# Products in Supabase: the plan (not connected yet)

Today the site reads the product catalogue from `src/content/products/catalogue.json`, made by
`npm run products` from the old raeda.ly system. The file holds the same rows, with the same
column names, as the tables in `migrations/`. Moving to Supabase changes only
`src/lib/products/data.ts` settings, never the page or the cards.

## Tables

- `categories`: id, slug, name_en, name_ar, sort_order, is_published
- `products`: id, legacy_id, slug, category_id, name_en, name_ar, code, description_en,
  description_ar, main_image_url, alt_text, sort_order, is_published, is_featured, created_at, updated_at
- `product_images`: id, product_id, image_url, alt_text, sort_order

One row per category, per product, per image. No prices anywhere.

## Who can do what

- Visitors (anon key): read published rows only (Row Level Security in the migration).
- Admins: signed-in users whose `app_metadata.role` is `admin` (set in the dashboard) can insert,
  update and delete, in the table editor or an admin screen.
- The service-role key is used only by the import script on a trusted machine. It never goes in
  the site, in `NEXT_PUBLIC_*` variables, or in the repository.
- Images: bucket `product-images` (public read, admin write), created by the migration.

## Steps when it is time

1. Create the Supabase project. Apply `migrations/` (`supabase db push`, or paste the SQL into the
   SQL editor).
2. Import the rows (re-runnable; products match on `legacy_id`, so nothing duplicates):
   `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run products -- --supabase`
3. Optional: copy the images from sys.raeda.ly into the `product-images` bucket and update
   `main_image_url` / `image_url` to the bucket's URLs (the old server should not stay a dependency).
4. In Netlify's environment (server side only): `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
   `data.ts` then reads Supabase; if Supabase does not answer within 4 s it falls back to the seed
   file, so the page is never blank. Data is cached for an hour.
5. Make an admin: in Authentication → Users, set the user's `app_metadata` to `{ "role": "admin" }`.

Card thumbnails: items with a `legacy_id` use the pre-made `/products/thumbs/<legacy_id>.webp`;
items an admin adds later use their `main_image_url` (or a Supabase image-transform URL, once set up
in `thumbOf()` in `data.ts`).
