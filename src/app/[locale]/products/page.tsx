import type { Metadata } from "next";
import { Alexandria } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { meta } from "@/content/global";
import { productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { formatNumber, localePath } from "@/lib/format";
import { getCategories, getProductCards } from "@/lib/products/data";
import { ChapterShell } from "@/components/chapters/ChapterShell";
import { ProductCatalogue } from "@/components/products/ProductCatalogue";
import "@/components/products/products.css";

/* /products: the real catalogue (12 categories, 349 items, imported 12 Dec 2026 from the old
   raeda.ly system by npm run products). Data only through lib/products/data.ts.
   The page opens on words, then every category as an equal card with its own cover (client,
   12 Dec 2026: show categories with covers, don't lead with chairs). No single product leads.
   Brand-book type and colours (Alexandria, IBM Plex Sans Arabic; blue, off-white, navy, green,
   gold) are scoped to this page in components/products/products.css. */

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["300", "700"],
  display: "swap",
  variable: "--font-alexandria",
});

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
      className={`products-page ${alexandria.variable}`}
    >
      <div className="pp-hero shell">
        <div className="pp-hero-text">
          <p data-reveal="" className="pp-eyebrow">
            {p.title[l]}
          </p>
          <h1 id="products-title" data-reveal="" className="pp-h1">
            {p.heading[l]}
          </h1>
          <p data-reveal="" className="pp-lead">
            {p.intro[l]}
          </p>
          <dl data-reveal="" className="pp-stats">
            <div>
              <dt className="sr-only">{p.stats.items[l]}</dt>
              <dd>
                <span className="pp-num">{formatNumber(cards.length, l)}</span> {p.stats.items[l]}
              </dd>
            </div>
            <div aria-hidden="true" className="pp-stats-rule" />
            <div>
              <dt className="sr-only">{p.stats.categories[l]}</dt>
              <dd>
                <span className="pp-num">{formatNumber(categories.length, l)}</span> {p.stats.categories[l]}
              </dd>
            </div>
          </dl>
          <a data-reveal="" href="#categories" className="pp-btn pp-btn-primary">
            {p.browse[l]}
          </a>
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
