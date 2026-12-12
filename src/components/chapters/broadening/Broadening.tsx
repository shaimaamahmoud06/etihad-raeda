import { Link } from "@/i18n/navigation";
import { broadening } from "@/content/pages/home";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { SplitWords } from "@/components/ui/SplitWords";
import { Arrow } from "@/components/ui/Arrow";
import type { ChapterProps } from "../registry";

/* 6. Products & collections: follows the 3D office, from how a space is composed to the furniture
   for your own. Heading and one line, the three collections (each with its WhatsApp price
   question), then the button into the Products page. No prices. The full-screen photo re-scale that
   used to open it was removed 12 Dec (it belonged to the old "sized for your office" headline and
   made three pinned scenes in a row). Brief: docs/HOMEPAGE.md → "6. Products & collections". */
export function Broadening({ locale, pageUrl }: ChapterProps) {
  const b = broadening;
  return (
    <div className="chapter-pad">
      <div className="shell">
        <p data-reveal="" className="eyebrow text-accent">
          {b.eyebrow[locale]}
        </p>
        <SplitWords as="h2" id="ch-broadening-title" text={b.headline[locale]} className="display t-h2 mt-5 max-w-[20ch]" />
        <p data-reveal="" className="t-lead mt-6 max-w-[36rem] text-fg/80">
          {b.body[locale]}
        </p>

        <ul className="mt-16 grid gap-14 md:grid-cols-3 md:gap-6 lg:mt-24 lg:gap-8">
          {b.collections.map((c, i) => (
            <li key={c.code} className={i === 1 ? "md:mt-16" : ""}>
              <PhotoSlot name={c.photo} locale={locale} parallax className="aspect-[4/5]" sizes="(min-width: 768px) 33vw, 100vw" />
              <div data-reveal="" className="mt-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="display t-h3">{c.name[locale]}</h3>
                  <span className="ltr label shrink-0 text-[0.68rem] tracking-[0.14em] text-accent">{c.code}</span>
                </div>
                <p className="mt-2 text-fg/70">{c.line[locale]}</p>
                <WhatsAppButton
                  locale={locale}
                  label={b.whatsappLabel[locale]}
                  pageUrl={pageUrl}
                  item={{ name: c.waName[locale], code: c.code, collection: c.name.en }}
                  placement="home-broadening"
                  className="mt-6 w-full"
                />
              </div>
            </li>
          ))}
        </ul>
        <p data-reveal="" className="mt-12 text-[0.9rem] text-fg/70">
          {b.note[locale]}
        </p>

        <div data-reveal="" className="mt-16 flex justify-center lg:mt-20">
          <Link href={b.link.href} className="btn btn-solid">
            {b.link.label[locale]}
            <Arrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
