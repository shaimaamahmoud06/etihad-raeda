"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { brand, headerButton, labels, menu } from "@/content/global";
import type { Locale } from "@/content/types";
import { effects } from "@/design/motion";
import { Monogram } from "@/components/ui/Monogram";

/* The header (§6.4). Exactly 5 menu items (Nov 29), listed in src/content/global.ts → menu, and
   all 5 are always on show (9 Dec): one row from 768 px, two rows below it (logo and language
   switch on top, the 5 names spread across the second row). There is no menu button.
   On the homepage the logo is held back for the first ~3.5 s (opening.css → .logo-delay, 20 Dec) and
   the names arrive once, about 1.5 s after the hero's words (pure CSS,
   globals.css → .nav-delay), so they still appear without JavaScript and at once with reduced motion.
   Transparent only on the homepage, at the very top, while the first chapter is dark. Solid after
   24 px and on every other page. Over the hero its own "Start your project" button is invisible (20 Dec),
   because the hero already shows it; it fades in once the header turns solid. Its space is kept,
   so the menu never shifts. Tucks away when scrolling down past 240 px; returns on scroll up or focus. */

type Props = { locale: Locale; firstChapterDark: boolean };

export function Header({ locale, firstChapterDark }: Props) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  // Only when the visit starts on the homepage; later page changes keep the names as they are.
  const [delayNav] = useState(isHome);
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const other: Locale = locale === "ar" ? "en" : "ar";

  // Scroll: solid state, tuck, reading progress. Updated once per animation frame.
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const canTuck = () =>
      effects.headerAutoHide &&
      !document.documentElement.classList.contains("force-reduce") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !headerRef.current?.contains(document.activeElement);

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const delta = y - last;
      if (y <= 240) {
        setTucked(false);
        last = y;
      } else if (delta > 6) {
        if (canTuck()) setTucked(true);
        last = y;
      } else if (delta < -6) {
        setTucked(false);
        last = y;
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const transparent = isHome && !scrolled && firstChapterDark;

  return (
    <header
      ref={headerRef}
      onFocus={() => setTucked(false)}
      className={`fixed inset-x-0 top-0 z-50 border-b text-stone transition-[background-color,border-color,transform] duration-700 ease-long ${
        transparent ? "border-transparent bg-transparent" : "border-stone/10 bg-ink-deep/97"
      } ${tucked ? "-translate-y-[101%]" : "translate-y-0"}`}
    >
      <div className="shell flex h-[var(--header-h)] flex-wrap content-center items-center gap-x-6 gap-y-2.5 md:flex-nowrap">
        <Link href="/" aria-label={brand.homeLabel[locale]} className={`flex shrink-0 items-center gap-3 ${delayNav ? "logo-delay" : ""}`}>
          <span className="block size-9 lg:size-10">
            <Monogram size="100%" strokeWidth={3} />
          </span>
          {locale === "ar" ? (
            <span className="font-display font-light text-[1.05rem] leading-tight">{brand.short.ar}</span>
          ) : (
            <span className="font-lockup text-[0.78rem] font-medium uppercase leading-tight tracking-[0.3em]">{brand.short.en}</span>
          )}
        </Link>

        <nav aria-label={labels.mainNav[locale]} className={`order-3 w-full md:order-none md:ms-auto md:w-auto ${delayNav ? "nav-delay" : ""}`}>
          <ul className="flex items-center justify-between md:justify-start md:gap-6 lg:gap-8 xl:gap-10">
            {menu.map((item, i) => {
              const current = pathname === item.href;
              return (
                <li key={item.href} className="nav-item" style={{ "--i": i } as CSSProperties}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className={`nav-link link-line label whitespace-nowrap font-medium transition-colors duration-700 ${
                      current ? "text-gold" : "text-stone/85 hover:text-stone"
                    }`}
                  >
                    {item.label[locale]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-3 sm:gap-5 md:ms-0">
          <Link
            href={pathname}
            locale={other}
            aria-label={labels.switchLabel[locale]}
            lang={other}
            className="link-line label inline-flex min-h-[44px] items-center text-[0.72rem] font-medium tracking-[0.18em] [&:lang(ar)]:text-[0.92rem]"
          >
            {labels.switchShort[locale]}
          </Link>
          {headerButton && (
            <Link
              href="/start-a-project"
              className={`btn btn-on-dark hidden min-h-[44px] whitespace-nowrap px-5 transition-[opacity,visibility] duration-700 ease-long xl:inline-flex ${transparent ? "invisible opacity-0" : "visible opacity-100"}`}
            >
              {labels.startProject[locale]}
            </Link>
          )}
        </div>
      </div>
      <div
        ref={progressRef}
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-px origin-left bg-gold/80 [[dir=rtl]_&]:origin-right"
        style={{ transform: "scaleX(0)" }}
      />
    </header>
  );
}
