import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { meta } from "@/content/global";
import { productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { localePath } from "@/lib/format";
import { getCategories, getProductCards } from "@/lib/products/data";
import { ChapterShell } from "@/components/chapters/ChapterShell";
import { ProductCatalogue } from "@/components/products/ProductCatalogue";
import "@/components/products/products.css";

/* /products: the real catalogue (12 categories, 349 items, imported 12 Dec 2026 from the old
   raeda.ly system by npm run products). Data only through lib/products/data.ts.
   The page opens on the big word «المنتجات» with the tub chair in front of it (13 Dec 2026, the
   client's products-mobile-v3 design), then the words, then every category as an equal card with
   its own cover (12 Dec 2026: show categories with covers).
   Brand-book type is site-wide (design/tokens.css); the brand-book colours (blue, off-white,
   navy, green, gold) are scoped to this page in components/products/products.css. */

export async function generateMetadata({ params }: PageProps<"/[locale]/products">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const l = locale as Locale;
  return {
    title: p.title[l],
    description: `${p.heading[l]} ${p.intro[l]}`,
    alternates: {
      canonical: localePath("/products", l),
      languages: { ar: "/products", en: "/en/products", "x-default": "/products" },
    },
  };
}

export default async function ProductsPage({ params }: PageProps<"/[locale]/products">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;

  const [categories, cards] = await Promise.all([getCategories(), getProductCards()]);
  const pageUrl = meta.siteUrl + localePath("/products", l);

  return (
    <ChapterShell
      name="products-page"
      tone="stone"
      labelledBy="products-title"
      depth={false}
      className="products-page"
    >
      <div className="pp-title shell">
        <div className="pp-title-inner">
          <h1 id="products-title" className="pp-title-word">
            <span aria-hidden="true">{p.display[l]}</span>
            <span className="sr-only">{p.title[l]}</span>
          </h1>
          {/* Pre-sized webp pair, so next/image adds nothing here (same as the category covers). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="pp-title-chair"
            src="/products/hero-chair-720.webp"
            srcSet="/products/hero-chair-360.webp 360w, /products/hero-chair-720.webp 720w"
            sizes="(min-width: 1024px) 15rem, 24vw"
            width={720}
            height={983}
            alt=""
            fetchPriority="high"
            decoding="async"
          />
        </div>
      </div>

      <div className="pp-hero shell">
        <div className="pp-hero-text">
          <h2 data-reveal="" className="pp-h1">
            {p.heading[l]}
          </h2>
          <p data-reveal="" className="pp-lead">
            {p.intro[l]}
          </p>
        </div>
      </div>

      <section id="catalogue" className="pp-catalogue shell" aria-labelledby="catalogue-title">
        <h2 id="catalogue-title" className="sr-only">
          {p.catalogueTitle[l]}
        </h2>
        <ProductCatalogue locale={l} categories={categories} items={cards} pageUrl={pageUrl} />
      </section>
    </ChapterShell>
  );
}
