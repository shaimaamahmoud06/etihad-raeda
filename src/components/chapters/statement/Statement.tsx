import type { ReactNode } from "react";
import { opening, statement } from "@/content/pages/home";
import type { ChapterProps } from "../registry";
import "./statement.css";

/* 1b. Statement (12 Dec 2026): who we are, in one sentence, then three pillars, on the brand blue.
   Alive but quiet (statement/motion.ts): the sentence lights up word by word as it is read
   (scroll-scrubbed), the pillars' rules draw in, and the numbers count up once.
   Server markup is the final state: every word lit, every number final.
   Brief: docs/HOMEPAGE.md → "1b. Statement". */

const NUMBER = /^(\d+)(\D*)$/;

/** A number in the copy: Alexandria Bold, counted up once by the motion. */
function Num({ value }: { value: string }) {
  return (
    <span className="num st-num" data-stat={value}>
      {value}
    </span>
  );
}

/** Plain text with any digits set as numbers ("و2500" keeps its Arabic prefix). */
function withNumbers(text: string): ReactNode[] {
  return text.split(/(\d+)/).map((part, i) => (/^\d+$/.test(part) ? <Num key={i} value={part} /> : part));
}

export function Statement({ locale }: ChapterProps) {
  const s = statement;
  const words = s.text[locale].split(/\s+/).filter(Boolean);
  return (
    <div className="st chapter-pad">
      {/* 13 Dec: the lit building reflected at the top of the blue, as on a polished floor. A copy of
          the hero's picture, framed exactly like the hero and flipped, so its first row matches the
          hero's last row; it blurs and fades out downward (statement.css → .st-reflect). */}
      <div aria-hidden="true" className="st-reflect">
        <div className="opening st-reflect-frame h-svh min-h-[36rem]">
          <img src={opening.film.desktop.poster} alt="" loading="lazy" decoding="async" className="opening-media" />
          <div className="opening-run opening-run-sky" />
          <div className="opening-run opening-run-ground" />
          <div className="st-reflect-shade" />
        </div>
      </div>
      <div className="shell">
        <h2 id="ch-statement-title" className="sr-only">
          {s.srTitle[locale]}
        </h2>
        <p className="st-text display">
          {words.map((w, i) => {
            const m = w.match(NUMBER);
            return (
              <span key={i}>
                <span data-st-word="">{m ? <><Num value={m[1]} />{m[2]}</> : w}</span>
                {i < words.length - 1 ? " " : null}
              </span>
            );
          })}
        </p>

        <ul className="st-pillars">
          {s.pillars.map((p, i) => (
            <li key={i} className="st-pillar">
              <span data-rule="" aria-hidden="true" className="st-rule" />
              <h3 data-reveal="" className="st-title display">
                {p.title[locale]}
              </h3>
              <p data-reveal="" className="st-line">
                {withNumbers(p.line[locale])}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
