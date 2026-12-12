import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { clientLogos, clientsPage } from "@/content/pages/clients";
import type { Locale } from "@/content/types";
import { fill, formatNumber, localePath } from "@/lib/format";
import { ChapterShell } from "@/components/chapters/ChapterShell";
import { ClientJump, ClientWall } from "@/components/clients/ClientWall";
import { SplitWords } from "@/components/ui/SplitWords";

/* /clients: every client logo the company supplied, by group (Dec 11).
   Data: src/content/pages/clients.ts. Logos: npm run logos. */

export async function generateMetadata({ params }: PageProps<"/[locale]/clients">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const l = locale as Locale;
  return {
    title: clientsPage.title[l],
    description: clientsPage.intro[l],
    alternates: {
      canonical: localePath("/clients", l),
      languages: { ar: "/clients", en: "/en/clients", "x-default": "/clients" },
    },
  };
}

export default async function ClientsPage({ params }: PageProps<"/[locale]/clients">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const p = clientsPage;

  return (
    <ChapterShell name="clients-page" tone="stone" labelledBy="clients-title" depth={false}>
      <div className="chapter-pad pt-[calc(var(--header-h)+5rem)]">
        <div className="shell">
          <SplitWords as="h1" id="clients-title" text={p.title[l]} className="display t-h1" />
          <p data-reveal="" className="t-lead mt-6 max-w-[40rem] text-fg/75">
            {p.intro[l]}
          </p>
          <p data-reveal="" className="label num mt-6 text-[0.75rem] tracking-[0.18em] text-accent uppercase">
            {fill(p.count[l], { n: formatNumber(clientLogos.length, l) })}
          </p>
          <div data-rule="" aria-hidden="true" className="mt-12 h-px bg-fg/15" />
          <div data-reveal="" className="mt-10">
            <ClientJump locale={l} />
          </div>
          <div className="mt-20 lg:mt-28">
            <ClientWall locale={l} />
          </div>
        </div>
      </div>
    </ChapterShell>
  );
}
