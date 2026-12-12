"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { photoSrc } from "@/content/pages/projects";
import type { Locale } from "@/content/types";
import { fill } from "@/lib/format";
import { getLenis } from "@/motion/lenis-store";
import { ProjectImage } from "./ProjectImage";

/* A project's gallery: the large opening photo, then a mixed sequence (pairs, panoramas, portrait
   crops, an offset pair), all in fixed-ratio boxes. Any photo opens the lightbox: larger image,
   previous/next, keyboard (arrows, Escape), swipe, close. */

type Words = { close: string; prev: string; next: string; position: string; open: string };
type Row = { kind: "pair" | "pano" | "portraits" | "offset"; ids: string[] };

/** The repeating rhythm, consumed in order. A short tail falls back to a pano or a pair. */
const rhythm: Row["kind"][] = ["pair", "pano", "portraits", "offset"];
const size: Record<Row["kind"], number> = { pair: 2, pano: 1, portraits: 3, offset: 2 };

function layout(ids: string[]): Row[] {
  const rows: Row[] = [];
  let i = 0;
  let r = 0;
  while (i < ids.length) {
    let kind = rhythm[r % rhythm.length];
    const left = ids.length - i;
    if (size[kind] > left) kind = left === 1 ? "pano" : "pair";
    rows.push({ kind, ids: ids.slice(i, i + size[kind]) });
    i += size[kind];
    r++;
  }
  return rows;
}

export function Gallery({
  slug,
  photos,
  name,
  focus,
  locale,
  words,
}: {
  slug: string;
  photos: string[];
  name: string;
  focus?: string;
  locale: Locale;
  words: Words;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [first, ...rest] = photos;
  const rows = layout(rest);
  const alt = (i: number) => `${name} — ${i + 1}`;

  const show = (i: number, el: HTMLElement) => {
    opener.current = el;
    setOpen(i);
  };

  const thumb = (id: string, cls: string, wide = false) => {
    const i = photos.indexOf(id);
    return (
      <button
        key={id}
        type="button"
        className={`gl-item photo ${cls}`}
        onClick={(e) => show(i, e.currentTarget)}
        aria-label={fill(words.open, { i: i + 1 })}
      >
        <span className="photo-media">
          <ProjectImage slug={slug} id={id} alt={alt(i)} size={wide ? "both" : "sm"} sizes={wide ? "(min-width: 768px) 90vw, 100vw" : undefined} />
        </span>
      </button>
    );
  };

  return (
    <>
      <button
        type="button"
        className="gl-item gl-opening photo"
        onClick={(e) => show(0, e.currentTarget)}
        aria-label={fill(words.open, { i: 1 })}
      >
        <span className="photo-media">
          <ProjectImage slug={slug} id={first} alt={alt(0)} size="both" sizes="(min-width: 1440px) 1360px, 100vw" priority focus={focus} />
        </span>
      </button>

      <div className="gl-rows">
        {rows.map((row, r) => (
          <div key={r} className="gl-row" data-kind={row.kind}>
            {row.ids.map((id, k) =>
              thumb(id, row.kind === "offset" ? (k === 0 ? "gl-tall" : "gl-land") : `gl-${row.kind}`, row.kind === "pano"),
            )}
          </div>
        ))}
      </div>

      {open !== null && (
        <Lightbox
          slug={slug}
          photos={photos}
          index={open}
          setIndex={setOpen}
          alt={alt}
          locale={locale}
          words={words}
          onClose={() => {
            setOpen(null);
            opener.current?.focus();
          }}
        />
      )}
    </>
  );
}

function Lightbox({
  slug,
  photos,
  index,
  setIndex,
  alt,
  locale,
  words,
  onClose,
}: {
  slug: string;
  photos: string[];
  index: number;
  setIndex: Dispatch<SetStateAction<number | null>>;
  alt: (i: number) => string;
  locale: Locale;
  words: Words;
  onClose: () => void;
}) {
  const n = photos.length;
  const rtl = locale === "ar";
  const go = useCallback((d: number) => setIndex((i) => ((i ?? 0) + d + n) % n), [n, setIndex]);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const src = photoSrc(slug, photos[index], "lg");

  // Lock the page behind, focus the dialog, give it back on close.
  useEffect(() => {
    const lenis = getLenis();
    lenis?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = prev;
    };
  }, []);

  // Keyboard: Escape closes; arrows move in reading direction (left = next in Arabic).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      else if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
      else if (e.key === "Tab" && dialog.current) {
        const f = [...dialog.current.querySelectorAll<HTMLElement>("button")];
        const i = f.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i === f.length - 1 ? 0 : i + 1;
        f[next]?.focus();
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, rtl]);

  // Warm the neighbours so next/previous is instant.
  useEffect(() => {
    for (const d of [1, -1]) {
      const img = new Image();
      img.src = photoSrc(slug, photos[(index + d + n) % n], "lg");
    }
  }, [index, n, photos, slug]);

  return (
    <div
      ref={dialog}
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label={alt(index)}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x;
        const dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) onClose();
      }}
    >
      <div className="lb-frame" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-made WebP, see ProjectImage */}
        <img
          key={src}
          src={src}
          alt={alt(index)}
          className="lb-img"
          data-loaded={loaded === src ? "" : undefined}
          onLoad={() => setLoaded(src)}
          draggable={false}
        />
      </div>

      <div className="lb-bar">
        <span className="lb-pos label num" aria-live="polite">
          {fill(words.position, { i: index + 1, n })}
        </span>
        <button ref={closeBtn} type="button" className="lb-btn lb-close" onClick={onClose} aria-label={words.close}>
          <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M2 2l14 14M16 2 2 16" />
          </svg>
        </button>
      </div>

      <button type="button" className="lb-btn lb-nav lb-prev" onClick={() => go(-1)} aria-label={words.prev}>
        <svg width="12" height="22" viewBox="0 0 12 22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M11 1 1 11l10 10" />
        </svg>
      </button>
      <button type="button" className="lb-btn lb-nav lb-next" onClick={() => go(1)} aria-label={words.next}>
        <svg width="12" height="22" viewBox="0 0 12 22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="m1 1 10 10L1 21" />
        </svg>
      </button>
    </div>
  );
}
