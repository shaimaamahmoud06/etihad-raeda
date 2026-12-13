"use client";

import { productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { fill, formatNumber } from "@/lib/format";
import type { Category } from "@/lib/products/types";
import "./categories.css";

/* /products: every category as an equal card with its own cover, a real product from that
   category (content/products/category-covers.json). Same size, same weight, in the categories'
   own order: no category, chairs included, leads. Pressing a card filters the catalogue below
   and brings it into view; pressing the chosen card again shows everything. */

type Props = {
  locale: Locale;
  categories: Category[];
  /** The chosen category's slug, or "all". */
  current: string;
  onChoose: (slug: string) => void;
};

/** "{n} pieces", with the Arabic number forms (1, 2, 3–10, 11 and up). */
export function piecesLabel(n: number, locale: Locale): string {
  const r = n % 100;
  const form = n === 1 ? "one" : n === 2 ? "two" : r >= 3 && r <= 10 ? "few" : "many";
  return fill(p.pieces[form][locale], { n: formatNumber(n, locale) });
}

export function CategoryCards({ locale, categories, current, onChoose }: Props) {
  return (
    <div className="pc-wrap" id="categories">
      <h2 className="pc-title">{p.categoriesTitle[locale]}</h2>
      <ul className="pc-grid">
        {categories.map((c, i) => {
          const chosen = current === c.slug;
          const name = c.name[locale];
          return (
            <li key={c.slug}>
              <button
                type="button"
                className="pc-card"
                aria-pressed={chosen}
                aria-label={`${fill(p.showCategory[locale], { c: name })} (${piecesLabel(c.count, locale)})`}
                onClick={() => onChoose(chosen ? "all" : c.slug)}
              >
                <span className={`pc-media${c.cover?.fit === "contain" ? " is-contain" : ""}`}>
                  {c.cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.cover.url}
                      alt={fill(p.coverAlt[locale], { item: c.cover.productName, c: name })}
                      width={800}
                      height={600}
                      loading={i < 4 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  )}
                </span>
                <span className="pc-text">
                  <span className="pc-name">{name}</span>
                  <span className="pc-count">{piecesLabel(c.count, locale)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
