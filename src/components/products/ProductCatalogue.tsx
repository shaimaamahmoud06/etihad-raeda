"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAGE_SIZE, productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { fill, formatNumber } from "@/lib/format";
import type { Category, Product, ProductCard, ProductOrigin } from "@/lib/products/types";
import { getLenis } from "@/motion/lenis-store";
import { AskOnWhatsApp } from "./AskOnWhatsApp";
import { CategoryCards } from "./CategoryCards";
import { ProductDialog } from "./ProductDialog";

/* /products: category cards (each with a cover) + category filter + origin filter + search + "show more" over the card list the server sends.
   Filters and search work together; changing any starts again from the first 24. Each chip's number
   counts what that chip would show with the other choices kept. Origin values come from the
   catalogue API (confirmed only; unknown products show under "All" only).
   Category, origin and search live in the address (?category=…&origin=…&q=…), an open item in ?item=…,
   so a link can be shared. The full item (gallery, description) is fetched when it is opened. */

type Props = {
  locale: Locale;
  categories: Category[];
  items: ProductCard[];
  /** The page's full address, for links in WhatsApp messages. */
  pageUrl: string;
};

/** Lower case, no spaces or punctuation: "B365 9945" matches "b3659945" and "365 99". */
const squash = (s: string) => s.toLowerCase().replace(/[\s\-_./\\()]+/g, "");

/** Every origin the API can return, in the client's order (20 Dec). All four chips always show,
    even at zero, so the filter reads the same before and after origins are confirmed. */
const ORIGIN_SLUGS: ProductOrigin[] = ["dutch", "italian", "turkish", "chinese"];

export function ProductCatalogue({ locale, categories, items, pageUrl }: Props) {
  const [category, setCategory] = useState("all");
  const [origin, setOrigin] = useState<"all" | ProductOrigin>("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [detailCache] = useState(() => new Map<string, Product>());
  const [ready, setReady] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  const catBySlug = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);

  // Start from the address (a shared link), once, after hydration.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("category");
    const o = params.get("origin");
    const q = params.get("q");
    const item = params.get("item");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the address bar */
    if (c && catBySlug.has(c)) setCategory(c);
    if (o && (ORIGIN_SLUGS as string[]).includes(o)) setOrigin(o as ProductOrigin);
    if (q) setQuery(q);
    if (item && items.some((i) => i.slug === item)) setOpenSlug(item);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [catBySlug, items]);

  // Keep the address in step (replace, never push: the back button leaves the page as usual).
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    const set = (k: string, v: string | null) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set("category", category === "all" ? null : category);
    set("origin", origin === "all" ? null : origin);
    set("q", query.trim() || null);
    set("item", openSlug);
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [ready, category, origin, query, openSlug]);

  const q = squash(query.trim());
  const searched = useMemo(
    () =>
      q
        ? items.filter(
            (i) =>
              squash(i.name).includes(q) ||
              (i.code ? squash(i.code).includes(q) : false) ||
              (i.origin
                ? squash(i.origin).includes(q) ||
                  squash(p.origins[i.origin].en).includes(q) ||
                  squash(p.origins[i.origin].ar).includes(q)
                : false),
          )
        : items,
    [items, q],
  );
  const inOrigin = useMemo(() => (origin === "all" ? searched : searched.filter((i) => i.origin === origin)), [searched, origin]);
  const inCategory = useMemo(
    () => (category === "all" ? searched : searched.filter((i) => i.categorySlug === category)),
    [searched, category],
  );
  /** Category chips count within the chosen origin; origin chips within the chosen category. */
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of inOrigin) m.set(i.categorySlug, (m.get(i.categorySlug) ?? 0) + 1);
    return m;
  }, [inOrigin]);
  const originCounts = useMemo(() => {
    const m = new Map<ProductOrigin, number>();
    for (const i of inCategory) if (i.origin) m.set(i.origin, (m.get(i.origin) ?? 0) + 1);
    return m;
  }, [inCategory]);
  const filtered = useMemo(
    () => (origin === "all" ? inCategory : inCategory.filter((i) => i.origin === origin)),
    [inCategory, origin],
  );
  const shown = filtered.slice(0, visible);
  const remaining = filtered.length - shown.length;

  const chooseCategory = (slug: string) => {
    setCategory(slug);
    setVisible(PAGE_SIZE);
  };
  const chooseOrigin = (o: "all" | ProductOrigin) => {
    setOrigin(o);
    setVisible(PAGE_SIZE);
  };
  /** From a category card: filter, then bring the list into view (smoothly, unless reduced motion). */
  const chooseFromCard = (slug: string) => {
    chooseCategory(slug);
    const el = toolsRef.current;
    if (!el || slug === "all") return;
    const offset = -(parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset });
    else el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const changeQuery = (v: string) => {
    setQuery(v);
    setVisible(PAGE_SIZE);
  };
  const resetAll = () => {
    setCategory("all");
    setOrigin("all");
    setQuery("");
    setVisible(PAGE_SIZE);
  };

  const openCard = useMemo(() => items.find((i) => i.slug === openSlug) ?? null, [items, openSlug]);
  const close = useCallback(() => setOpenSlug(null), []);

  if (!items.length) {
    return <p className="pp-state">{p.empty[locale]}</p>;
  }

  return (
    <>
      <CategoryCards locale={locale} categories={categories} current={category} onChoose={chooseFromCard} />

      <div className="pp-tools" ref={toolsRef}>
        <div className="pp-search">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <circle cx="7.75" cy="7.75" r="5.75" stroke="currentColor" strokeWidth="1.2" />
            <path d="m12 12 4.5 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder={p.search[locale]}
            aria-label={p.search[locale]}
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button type="button" className="pp-search-clear" onClick={() => changeQuery("")} aria-label={p.clearSearch[locale]}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          )}
        </div>

        <div className="pp-filters" role="group" aria-label={p.filterLabel[locale]}>
          <button
            type="button"
            className="pp-chip"
            aria-pressed={category === "all"}
            onClick={() => chooseCategory("all")}
          >
            <span>{p.all[locale]}</span>
            <span className="pp-chip-n">{formatNumber(inOrigin.length, locale)}</span>
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              className="pp-chip"
              aria-pressed={category === c.slug}
              onClick={() => chooseCategory(c.slug)}
            >
              <span>{c.name[locale]}</span>
              <span className="pp-chip-n">{formatNumber(counts.get(c.slug) ?? 0, locale)}</span>
            </button>
          ))}
        </div>

        <div className="pp-filters pp-origins" role="group" aria-labelledby="pp-origin-label">
          <span id="pp-origin-label" className="pp-filter-label">
            {p.originFilter[locale]}
          </span>
          <button type="button" className="pp-chip" aria-pressed={origin === "all"} onClick={() => chooseOrigin("all")}>
            <span>{p.all[locale]}</span>
            <span className="pp-chip-n">{formatNumber(inCategory.length, locale)}</span>
          </button>
          {ORIGIN_SLUGS.map((o) => (
            <button key={o} type="button" className="pp-chip" aria-pressed={origin === o} onClick={() => chooseOrigin(o)}>
              <span>{p.origins[o][locale]}</span>
              <span className="pp-chip-n">{formatNumber(originCounts.get(o) ?? 0, locale)}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="pp-count" aria-live="polite">
        {fill(p.showing[locale], {
          shown: formatNumber(shown.length, locale),
          total: formatNumber(filtered.length, locale),
        })}
      </p>

      {filtered.length === 0 ? (
        <div className="pp-state">
          <p>{p.noResults[locale]}</p>
          <button type="button" className="pp-btn pp-btn-line" onClick={resetAll}>
            {p.reset[locale]}
          </button>
        </div>
      ) : (
        <ul className="pp-grid">
          {shown.map((item) => {
            const cat = catBySlug.get(item.categorySlug);
            return (
              <li key={item.slug} className="pp-card">
                <button type="button" className="pp-card-open" aria-haspopup="dialog" onClick={() => setOpenSlug(item.slug)}>
                  <span className="pp-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbUrl}
                      alt={locale === "en" ? item.alt : `${item.name} — ${cat?.name.ar ?? ""}`}
                      width={560}
                      height={560}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => e.currentTarget.parentElement?.classList.add("is-missing")}
                    />
                  </span>
                  <span className="pp-card-cat">{cat?.name[locale]}</span>
                  <span className="pp-name ltr">{item.name}</span>
                  {item.code && (
                    <span className="pp-code">
                      <span className="sr-only">{p.code[locale]}: </span>
                      <span className="ltr">{item.code}</span>
                    </span>
                  )}
                </button>
                <AskOnWhatsApp
                  locale={locale}
                  pageUrl={pageUrl}
                  item={{ ...item, category: cat?.name.en ?? "" }}
                  placement="products-card"
                />
              </li>
            );
          })}
        </ul>
      )}

      {remaining > 0 && (
        <div className="pp-more">
          <button type="button" className="pp-btn pp-btn-line" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            {fill(p.next[locale], { n: formatNumber(Math.min(PAGE_SIZE, remaining), locale) })}
          </button>
        </div>
      )}

      <ProductDialog
        locale={locale}
        card={openCard}
        category={openCard ? (catBySlug.get(openCard.categorySlug) ?? null) : null}
        pageUrl={pageUrl}
        cache={detailCache}
        onClose={close}
      />
    </>
  );
}
