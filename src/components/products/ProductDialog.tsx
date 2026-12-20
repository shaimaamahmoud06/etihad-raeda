"use client";

import { useEffect, useRef, useState } from "react";
import { productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { fill, formatNumber } from "@/lib/format";
import type { Category, Product, ProductCard } from "@/lib/products/types";
import { getLenis } from "@/motion/lenis-store";
import { AskOnWhatsApp } from "./AskOnWhatsApp";

/* One item in full: gallery, description, code, category, WhatsApp.
   A native <dialog> (focus stays inside, Esc closes, focus returns to the card). Full screen on a
   phone, two columns from 900 px. The gallery is a scroll-snap row: swipe, arrows, keys or the
   small pictures under it. The first picture is the card's thumbnail (already loaded, at most
   560 px, and most catalogue photos are no larger); the rest arrives from
   /api/products/<slug>. Pictures load lazily, one or two at a time as they come into view. */

type Props = {
  locale: Locale;
  card: ProductCard | null;
  category: Category | null;
  pageUrl: string;
  cache: Map<string, Product>;
  onClose: () => void;
};

type State = { slug: string; status: "loading" | "ready" | "error"; product?: Product };

export function ProductDialog({ locale, card, category, pageUrl, cache, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State | null>(null);
  const [active, setActive] = useState(0);
  const [attempt, setAttempt] = useState(0);

  // Open / close the native dialog, and pause smooth scroll behind it.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (card && !d.open) {
      d.showModal();
      getLenis()?.stop();
      document.documentElement.classList.add("pp-locked");
    } else if (!card && d.open) {
      d.close();
    }
  }, [card]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onDialogClose = () => {
      getLenis()?.start();
      document.documentElement.classList.remove("pp-locked");
      onClose();
    };
    d.addEventListener("close", onDialogClose);
    return () => d.removeEventListener("close", onDialogClose);
  }, [onClose]);

  // Fetch the full item.
  const slug = card?.slug ?? null;
  useEffect(() => {
    if (!slug) return;
    /* eslint-disable react-hooks/set-state-in-effect -- reset for the newly opened item */
    setActive(0);
    trackRef.current?.scrollTo({ left: 0 });
    const cached = cache.get(slug);
    if (cached) {
      setState({ slug, status: "ready", product: cached });
      return;
    }
    setState({ slug, status: "loading" });
    /* eslint-enable react-hooks/set-state-in-effect */
    const ctrl = new AbortController();
    fetch(`/api/products/${encodeURIComponent(slug)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Product>) : Promise.reject(new Error(String(r.status)))))
      .then((product) => {
        cache.set(slug, product);
        setState({ slug, status: "ready", product });
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setState({ slug, status: "error" });
      });
    return () => ctrl.abort();
  }, [slug, cache, attempt]);

  const current = state && state.slug === slug ? state : null;
  const product = current?.product;
  const images = product?.images ?? (card ? [{ url: card.thumbUrl, alt: card.alt }] : []);

  // Which picture is in view.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { root: track, threshold: 0.6 },
    );
    track.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [images.length, slug]);

  const go = (i: number) => {
    const n = images.length;
    if (!n) return;
    const next = (i + n) % n;
    const track = trackRef.current;
    if (!track) return;
    // Slides are one track wide; in Arabic the track scrolls towards negative numbers.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: (locale === "ar" ? -1 : 1) * next * track.clientWidth, behavior: reduce ? "auto" : "smooth" });
    setActive(next);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const rtl = locale === "ar";
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      e.preventDefault();
      go(active - 1);
    }
  };

  // Detail wins when loaded (an explicit null = cleared); before that, the card's origin.
  const origin = product ? product.origin : (card?.origin ?? null);
  const description = product?.description[locale] ?? product?.description.en ?? null;
  const descriptionIsEnglish = !product?.description[locale] && !!product?.description.en;

  return (
    <dialog
      ref={dialogRef}
      className="pp-dialog"
      aria-labelledby="pp-dialog-title"
      data-lenis-prevent=""
      onClick={(e) => {
        if (e.target === e.currentTarget) dialogRef.current?.close();
      }}
    >
      {card && (
        <div className="pp-dialog-body">
          <button type="button" className="pp-close" onClick={() => dialogRef.current?.close()} autoFocus>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M3 3l12 12M15 3 3 15" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <span className="sr-only">{p.close[locale]}</span>
          </button>

          <div className="pp-gallery" onKeyDown={onKey}>
            <div
              ref={trackRef}
              className="pp-track"
              tabIndex={0}
              role="region"
              aria-roledescription={locale === "ar" ? "معرض صور" : "gallery"}
              aria-label={card.name}
            >
              {images.map((img, i) => (
                <figure key={img.url + i} className="pp-slide" data-i={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={i === 0 ? card.thumbUrl : img.url}
                    alt={locale === "en" ? img.alt : `${card.name} — ${category?.name.ar ?? ""}`}
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    onError={(e) => e.currentTarget.parentElement?.classList.add("is-missing")}
                  />
                </figure>
              ))}
            </div>
            {images.length > 1 && (
              <>
                <div className="pp-gallery-nav">
                  <button type="button" onClick={() => go(active - 1)} aria-label={p.prev[locale]}>
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="pp-flip">
                      <path d="M11 3 5 9l6 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                  </button>
                  <span className="pp-gallery-count" aria-live="polite">
                    <span className="sr-only">
                      {fill(p.picture[locale], { i: formatNumber(active + 1, locale), n: formatNumber(images.length, locale) })}
                    </span>
                    <span aria-hidden="true" dir="ltr">
                      <span className="pp-num">{formatNumber(active + 1, locale)}</span> / {formatNumber(images.length, locale)}
                    </span>
                  </span>
                  <button type="button" onClick={() => go(active + 1)} aria-label={p.nextImage[locale]}>
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="pp-flip">
                      <path d="m7 3 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                  </button>
                </div>
                <ol className="pp-thumbs">
                  {images.map((img, i) => (
                    <li key={img.url + i}>
                      <button
                        type="button"
                        aria-current={i === active}
                        aria-label={fill(p.picture[locale], {
                          i: formatNumber(i + 1, locale),
                          n: formatNumber(images.length, locale),
                        })}
                        onClick={() => go(i)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={i === 0 ? card.thumbUrl : img.url} alt="" loading="lazy" decoding="async" />
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>

          <div className="pp-info">
            <p className="pp-card-cat">{category?.name[locale]}</p>
            <h2 id="pp-dialog-title" className="pp-dialog-name ltr">
              {card.name}
            </h2>
            <dl className="pp-facts">
              {card.code && (
                <div>
                  <dt>{p.code[locale]}</dt>
                  <dd className="ltr">{card.code}</dd>
                </div>
              )}
              <div>
                <dt>{p.category[locale]}</dt>
                <dd>{category?.name[locale]}</dd>
              </div>
              {origin && (
                <div>
                  <dt>{p.origin[locale]}</dt>
                  <dd>{p.origins[origin][locale]}</dd>
                </div>
              )}
            </dl>

            {current?.status === "loading" && (
              <p className="pp-loading" role="status">
                <span className="pp-spinner" aria-hidden="true" />
                {p.loading[locale]}
              </p>
            )}
            {current?.status === "error" && (
              <div className="pp-loading" role="alert">
                <span>{p.failed[locale]}</span>
                <button type="button" className="pp-text-btn" onClick={() => setAttempt((a) => a + 1)}>
                  {p.retry[locale]}
                </button>
              </div>
            )}
            {description && (
              <div className="pp-desc">
                {descriptionIsEnglish && p.descriptionNote[locale] && (
                  <p className="pp-desc-note">{p.descriptionNote[locale]}</p>
                )}
                <p lang={descriptionIsEnglish ? "en" : locale} dir={descriptionIsEnglish ? "ltr" : undefined}>
                  {description}
                </p>
              </div>
            )}

            <AskOnWhatsApp
              locale={locale}
              pageUrl={pageUrl}
              item={{ ...card, category: category?.name.en ?? "" }}
              placement="products-detail"
              className="pp-wa-primary"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
