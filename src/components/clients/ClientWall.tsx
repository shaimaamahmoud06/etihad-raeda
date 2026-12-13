import { clientGroups, clientLogos, logoBox, logoOf } from "@/content/pages/clients";
import type { Locale } from "@/content/types";
import "./clients.css";

/* /clients: every logo, group by group, each in a hairline cell with its name under it.
   Logos are sized by area (logoBox), so seals and long wordmarks look equally heavy.
   Data: src/content/pages/clients.ts. */

export function ClientWall({ locale }: { locale: Locale }) {
  return (
    <div className="grid gap-20 lg:gap-28">
      {clientGroups.map((g) => {
        const items = clientLogos.filter((c) => c.group === g.key);
        return (
          <section key={g.key} id={g.key} className="cl-group" aria-labelledby={`cl-${g.key}`}>
            <h2 id={`cl-${g.key}`} className="display t-h3 mb-8 lg:mb-10">
              {g.label[locale]}
            </h2>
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
