import { Alexandria, IBM_Plex_Sans_Arabic } from "next/font/google";

/* Brand Book 2026 type system (12 Dec 2026). Two families, four faces, nothing else loads:
   - Alexandria Light 300: headings and display, both languages.        → --ff-display
   - Alexandria Bold 700: numbers, stats, counts, years, phone digits.  → --ff-num
   - Alexandria SemiBold 600: only the Products page title word (13 Dec); fetched only there.
   - Alexandria Medium 500: only the line over the 3D office (13 Dec); fetched only there.
   - IBM Plex Sans Arabic 400 / 500: body / small labels and buttons.   → --ff-body, --ff-label
   Each has Arabic + Latin subsets (Plex Sans Arabic carries its own Latin, used for English body).
   Alexandria is two calls so only the light face (the hero headline) is preloaded; the bold
   numbers face loads on demand. Self-hosted at build time, display: swap.
   Roles and weights are mapped once in design/tokens.css; use those tokens, not these variables.
   When fonts finish loading, every scroll scene is re-measured (Arabic line lengths change). */

export const alexandriaLight = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["300"],
  display: "swap",
  variable: "--font-alexandria",
});

export const alexandriaBold = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-alexandria-bold",
});

export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex",
});

export const fontVariables = [alexandriaLight.variable, alexandriaBold.variable, plexArabic.variable].join(" ");
