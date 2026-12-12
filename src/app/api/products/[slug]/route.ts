import { getProduct } from "@/lib/products/data";

/* One product in full (gallery, description) for the detail view on /products.
   The grid ships only what cards need; this is fetched when a visitor opens an item. */

export async function GET(_req: Request, { params }: RouteContext<"/api/products/[slug]">) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(product, {
    headers: { "cache-control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
