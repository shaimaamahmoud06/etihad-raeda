# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Etihad Raeda Office Furniture website: Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19, next-intl, Tailwind 4, GSAP 3 + ScrollTrigger, Lenis smooth scroll. Arabic first at `/` (RTL), English at `/en`. Built from `website-rebuild-brief final.md` (section numbers like §5.3 in comments refer to that brief).

## Commands

```bash
npm run dev      # next dev on port 3100
npm run check    # tsc --noEmit + eslint src; prints "All good: no problems found."
npm run build    # production build (dev output lives in .next/dev, so it can run beside a dev server)
npm run photos   # resize the project photos listed in content/pages/projects.ts into public/projects/
npm run logos    # trim and resize the client logos into public/logos/ (+ content/pages/client-logos.json)
npm run products # import the catalogue from sys.raeda.ly → content/products/catalogue.json + public/products/ (checks counts)
```

- Claude's preview server is the `website` entry in `../.claude/launch.json` (`next dev --port 3110`). Don't stop it.
- There is no test suite. Verify with `npm run check` and in the browser.
- `?motion=reduce` on any URL gives the still version (no intro, no smooth scroll, everything visible).

## Where the code lives and how it ships

- **This folder is not a git repository.** The GitHub repo `shaimaamahmoud06/etihad-raeda` is checked out at `~/Documents/GitHub/etihad raeda`, and Netlify (site `etihad-raeda`) builds production from its `main` branch. Pull requests get deploy previews (`deploy-preview-<n>--etihad-raeda.netlify.app`). Changes made here must be copied into that checkout to be committed; diff the two first.
- `netlify.toml` holds only a commented cache-header template for the next frame animation (the `/hero/*` walk frames were deleted 8 Dec 2026). Static files bypass the middleware (`src/proxy.ts` matcher excludes paths with a dot).

## Architecture

**Content is separate from code.** Words, photos, chapter order and tones live in `src/content/` (`global.ts`, `pages/*.ts`), each string as `{ ar, en }`. Design tokens are in `src/design/tokens.css`; all motion settings (speeds, eases, switches, frame player tuning) are in `src/design/motion.ts`. Edit those before touching components. Lines marked `verify:` are client claims awaiting confirmation and are never rendered.

**Homepage = ordered chapters** (opening, clients, selectedWork, drawing, descent, broadening, showroom, closing; order set 12 Dec 2026). `allChapters` lists every section that exists; `chapterOrder` is the shown subset, so hiding or restoring one is a single line (generations is hidden, 12 Dec). The plain-English brief per section (layout, motion, copy, open questions) is `../docs/HOMEPAGE.md`; keep it in step with changes. `src/app/[locale]/page.tsx` renders `chapterOrder` from `content/pages/home.ts`. Each name maps to a component via `components/chapters/registry.ts`, which is wrapped in `ChapterShell`. `ChapterShell` (client) runs, under `gsap.matchMedia` for no-reduced-motion only: colour hand-off between chapter tones, the chapter's own choreography from `components/chapters/motions.ts` (`<chapter>/motion.ts`, may return a cleanup), shared data-attribute presets, an optional depth exit, then one batched `scheduleRefresh()`. Server markup is always the final visible state; motion only adds the journey. Depth exit must stay off for pinned/sticky chapters (a transformed ancestor breaks pinning).

**Shared motion** is in `src/motion/`: `engine.ts` (GSAP/ScrollTrigger registration, presets, colour hand-off, refresh batching), `lenis-store.ts` (the Lenis instance, created in `components/layout/SmoothScroll.tsx`), `intro.ts` (curtain intro timing; the opening's entrance waits on `introDelay()`).

**Opening (screen 1)** is an 8.8 s looping night film of the showroom under moving clouds, no visible headline (20 Dec 2026): `public/opening/sky-desktop.{mp4,jpg}` on every screen (the old `night-*` files are unused), started by `components/chapters/opening/motion.ts` (no `autoplay` attribute, so reduced motion and Save-Data never download it). `src/motion/opening-ready.ts` exports `openingReady` (film can play through, skipped, or 4 s): anything heavy loading in the background must await it.

**Frame player** (kept for the coming shorter 3D animation; the office walk that used it was deleted 8 Dec 2026): `WalkPlayer` in `src/motion/hero-walk.ts` draws a scroll-scrubbed frame sequence to a canvas and can drive a paused GSAP timeline for overlays. Loading/decoding is in `hero-walk-loader.ts`, run in `hero-walk.worker.ts` (falls back to inline); frames need a `manifest.json` per variant. Tuning in `design/motion.ts` → `walk`. Export notes: `../web/hero/README.md`; rules: `../3D-SCROLL-FRAMES-RULES.md`. Don't decode with `createImageBitmap` `resizeWidth` (measured 2–3× slower). In dev, `window.__heroWalk` exposes `{frame, blend, position, held}`. For a reference of how a chapter wires it up, see `components/chapters/hero/` on `main` in the GitHub checkout (the walk as it shipped).

**i18n:** `src/i18n/routing.ts` (`ar` default, `localePrefix: "as-needed"`, no detection). Pages call `setRequestLocale`; use `localePath()` from `lib/format.ts` for links.

**Pages:** `/projects` and the galleries at `/projects/<slug>` read `content/pages/projects.ts` (the homepage shows `featured` 1–3). Project photos are pre-made WebP in `public/projects/<slug>/`, generated by `npm run photos` (`scripts/project-photos.mjs`) from the client's originals; never copy originals into the site. `/clients` and the homepage logo marquee read `content/pages/clients.ts` (logos made by `npm run logos`). `/products` reads the catalogue only through `lib/products/data.ts` (seed file today, Supabase later; see `supabase/README.md`); its brand-book colours are scoped in `components/products/products.css`. Type is site-wide: Alexandria 300 (`--ff-display`) / 700 (`--ff-num`, `.num`), IBM Plex Sans Arabic 400 (`--ff-body`) / 500 (`--ff-label`), loaded in `design/fonts.ts`, mapped in `design/tokens.css`; never add another family or a weight above 700. Contact is a holding page (`content/pages/holding-pages.ts`). Pages outside the homepage wrap their content in `ChapterShell` so `data-reveal` etc. animate. Numbers are Western in both languages (`lib/format.ts`).

**Form:** "Start a project" is `app/[locale]/start-a-project` + `components/form/ProjectForm.tsx`, validation rules in `lib/form-rules.ts`, server action in `actions/project.ts` (backend not built yet).

## Gotchas

- After CSS/token changes the dev server can serve stale CSS; restart or hard-reload before judging.
- Judge loading performance on a deployed URL, not `next dev`.
