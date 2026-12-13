import { projectsBanner } from "@/content/pages/home";
import type { ChapterProps } from "../registry";
import "./projects-banner.css";

/* 2b. Projects banner (13 Dec 2026): the client's atrium photo, full width, with «المشاريع» set
   large in white Alexandria Medium on the empty carpet at the lower left. No box behind the word:
   a faint navy fade (projects-banner.css → .pb-fade) keeps it readable. The whole photo shows at
   every width (3:2, never cropped), and the word and its margins scale with it. No parallax (it would crop
   the photo); the word comes up with the shared reveal. Server markup is the
   final state. The word sits at the physical lower left in both languages, where the floor is empty.
   Brief: docs/HOMEPAGE.md → "2b. Projects banner". */
export function ProjectsBanner({ locale }: ChapterProps) {
  const b = projectsBanner;
  return (
    <div className="pb">
      <figure className="photo pb-frame">
        <div className="photo-media" data-photo-media="">
          <picture>
            <img
              src={b.photo.desktop[1].src}
              srcSet={b.photo.desktop.map((f) => `${f.src} ${f.w}w`).join(", ")}
              sizes="100vw"
              alt={b.photo.alt[locale]}
              loading="lazy"
              decoding="async"
              className="pb-img"
            />
          </picture>
        </div>
        <div aria-hidden="true" className="pb-fade" />
        <h2 id="ch-projectsBanner-title" dir={locale === "ar" ? "rtl" : "ltr"} className="pb-word">
          <span data-reveal="">{b.word[locale]}</span>
        </h2>
      </figure>
    </div>
  );
}
