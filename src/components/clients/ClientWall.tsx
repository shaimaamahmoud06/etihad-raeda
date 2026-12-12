import { clientGroups, clientLogos, logoBox, logoOf } from "@/content/pages/clients";
import type { Locale } from "@/content/types";
import { formatNumber } from "@/lib/format";
import "./clients.css";

/* /clients: every logo, group by group, each in a hairline cell with its name under it.
   Logos are sized by area (logoBox), so seals and long wordmarks look equally heavy.
   Data: src/content/pages/clients.ts. */

export function ClientJump({ locale }: { locale: Locale }) {
  return (
    <nav aria-label={locale === "ar" ? "مجموعات العملاء" : "Client groups"}>
      <ul className="cl-jump">
        {clientGroups.map((g) => (
          <li key={g.key}>
            <a href={`#${g.key}`}>
              {g.label[locale]}
              <span className="num text-[0.75rem] text-accent">{formatNumber(clientLogos.filter((c) => c.group === g.key).length, locale)}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ClientWall({ locale }: { locale: Locale }) {
  return (
    <div className="grid gap-20 lg:gap-28">
      {clientGroups.map((g) => {
        const items = clientLogos.filter((c) => c.group === g.key);
        return (
          <section key={g.key} id={g.key} className="cl-group" aria-labelledby={`cl-${g.key}`}>
            <div className="mb-8 flex items-baseline justify-between gap-6 lg:mb-10">
              <h2 id={`cl-${g.key}`} className="display t-h3">
                {g.label[locale]}
              </h2>
              <span className="num label text-[0.75rem] text-accent">{formatNumber(items.length, locale)}</span>
            </div>
            <ul data-reveal="" className="cl-grid">
              {items.map((c) => {
                const { src, ratio } = logoOf(c);
                const { w, h } = logoBox(ratio, 92, 210);
                return (
                  <li key={c.id} className="cl-cell">
                    <div className="cl-logo">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small pre-made WebP logos */}
                      <img src={src} alt="" width={w} height={h} style={{ width: w }} loading="lazy" decoding="async" />
                    </div>
                    <p className="cl-name">{c.name[locale]}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
