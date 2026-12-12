import { Link } from "@/i18n/navigation";
import { clients } from "@/content/pages/home";
import { homeRow, logoBox, logoOf, type ClientLogo } from "@/content/pages/clients";
import type { Locale } from "@/content/types";
import { SplitWords } from "@/components/ui/SplitWords";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";

/* 2. Clients: two rows of 7 logos gliding in opposite directions (Nov 29; the client's 14, Dec 11).
   Pure CSS. Each row is drawn twice, end to end, so the loop has no seam; the copy is hidden from
   screen readers. Hover pauses it; with reduced motion it is a still, wrapped grid. Logos are sized
   by area, so a round seal and a long wordmark look equally heavy. All logos: /clients.
   Data: src/content/pages/clients.ts. Brief: docs/HOMEPAGE.md → "2. Clients". */

function Mark({ c, locale }: { c: ClientLogo; locale: Locale }) {
  const { src, ratio } = logoOf(c);
  const { w, h } = logoBox(ratio, 76, 190);
  // eslint-disable-next-line @next/next/no-img-element -- small pre-made WebP logos, no resizing needed
  return <img src={src} alt={c.name[locale]} width={w} height={h} className="logo-mark" style={{ width: w, height: h }} loading="lazy" decoding="async" />;
}

function Row({ items, locale, reverse }: { items: ClientLogo[]; locale: Locale; reverse?: boolean }) {
  const list = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="marquee-list">
      {items.map((c) => (
        <li key={c.id} className="marquee-item">
          <Mark c={c} locale={locale} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`marquee ${reverse ? "marquee-reverse" : ""}`} style={{ "--marquee-s": `${clients.secondsPerLoop}s` } as React.CSSProperties}>
      <div className="marquee-track">
        {list(false)}
        {list(true)}
      </div>
    </div>
  );
}

export function Clients({ locale }: ChapterProps) {
  const c = clients;
  return (
    <div className="chapter-pad overflow-hidden">
      <div className="shell">
        <p data-reveal="" className="eyebrow text-accent">
          {c.eyebrow[locale]}
        </p>
        <SplitWords as="h2" id="ch-clients-title" text={c.headline[locale]} className="display t-h2 mt-6 max-w-[22ch]" />
      </div>
      <div data-reveal="" className="mt-16 grid gap-10 lg:mt-20 lg:gap-12">
        <Row items={homeRow(1)} locale={locale} />
        <Row items={homeRow(2)} locale={locale} reverse />
      </div>
      <div data-reveal="" className="shell mt-16 flex justify-center lg:mt-20">
        <Link href={c.all.href} className="btn btn-solid">
          {c.all.label[locale]}
          <Arrow />
        </Link>
      </div>
    </div>
  );
}
