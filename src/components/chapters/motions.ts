"use client";

import type { ChapterName } from "@/content/pages/home";
import { openingMotion } from "./opening/motion";
import { statementMotion } from "./statement/motion";
import { drawingMotion } from "./drawing/motion";
import { descentMotion } from "./descent/motion";

/** name → its own choreography (run before the shared presets). May return a cleanup.
    Chapters without an entry use the shared presets only. */
export type ChapterMotion = (section: HTMLElement) => void | (() => void);

export const chapterMotions: Partial<Record<ChapterName, ChapterMotion>> = {
  opening: openingMotion,
  statement: statementMotion,
  drawing: drawingMotion,
  descent: descentMotion,
};
