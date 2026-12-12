"use client";

import { whatsapp } from "@/content/global";
import { productsPage as p } from "@/content/pages/products";
import type { Locale } from "@/content/types";
import { fill } from "@/lib/format";
import { track } from "@/lib/track";
import { WhatsAppGlyph } from "@/components/ui/WhatsAppButton";

/* «اسأل على واتساب» / "Ask on WhatsApp" for one item: wa.me with the item's name, its code
   when it has one, and a link that opens the item on /products. Prices are given in the chat. */

export function waHrefFor(locale: Locale, pageUrl: string, item: { name: string; code: string | null; slug: string }) {
  const text = fill(p.waMessage[locale], {
    item: item.name,
    code: item.code ? fill(p.waCode[locale], { code: item.code }) : "",
    link: `${pageUrl}?item=${encodeURIComponent(item.slug)}`,
  });
  return `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(text)}`;
}

export function AskOnWhatsApp({
  locale,
  pageUrl,
  item,
  placement,
  className = "",
}: {
  locale: Locale;
  pageUrl: string;
  item: { name: string; code: string | null; slug: string; category: string };
  placement: "products-card" | "products-detail";
  className?: string;
}) {
  return (
    <a
      href={waHrefFor(locale, pageUrl, item)}
      target="_blank"
      rel="noopener noreferrer"
      className={`pp-wa ${className}`}
      onClick={() =>
        track("wa_click", { item: item.name, code: item.code ?? "", collection: item.category, placement })
      }
    >
      <WhatsAppGlyph />
      <span>{p.ask[locale]}</span>
      <span className="sr-only">
        {" "}
        — <span className="ltr">{item.name}</span>
        {locale === "ar" ? " (يفتح في نافذة جديدة)" : " (opens in a new tab)"}
      </span>
    </a>
  );
}

