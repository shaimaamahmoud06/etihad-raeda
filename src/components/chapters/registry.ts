import type { ComponentType } from "react";
import type { ChapterName } from "@/content/pages/home";
import type { Locale } from "@/content/types";
import type { ProjectView } from "@/content/pages/projects";
import { Opening } from "./opening/Opening";
import { Statement } from "./statement/Statement";
import { Clients } from "./clients/Clients";
import { ProjectsBanner } from "./projectsBanner/ProjectsBanner";
import { Generations } from "./generations/Generations";
import { SelectedWork } from "./selectedWork/SelectedWork";
import { Drawing } from "./drawing/Drawing";
import { Descent } from "./descent/Descent";
import { Broadening } from "./broadening/Broadening";
import { Showroom } from "./showroom/Showroom";
import { Closing } from "./closing/Closing";

/* name → component, depth exit and section classes. Depth exit is off for pinned or sticky
   chapters (a transformed ancestor breaks pinning), and for the opening and the closing.
   To add a section: make its folder here, add it below, and add its name to chapterOrder
   and chapterTones in src/content/pages/home.ts. */

export type ChapterProps = {
  locale: Locale;
  pageUrl: string;
  /** Featured projects from lib/projects/data.ts (API/fallback), for SelectedWork. */
  featuredProjects: ProjectView[];
};

type Entry = { Component: ComponentType<ChapterProps>; depth: boolean; className?: string };

export const registry: Record<ChapterName, Entry> = {
  opening: { Component: Opening, depth: false },
  statement: { Component: Statement, depth: true },
  clients: { Component: Clients, depth: true },
  projectsBanner: { Component: ProjectsBanner, depth: false },
  generations: { Component: Generations, depth: true },
  selectedWork: { Component: SelectedWork, depth: true },
  drawing: { Component: Drawing, depth: false },
  descent: { Component: Descent, depth: false },
  broadening: { Component: Broadening, depth: false },
  showroom: { Component: Showroom, depth: true },
  closing: { Component: Closing, depth: false },
};
