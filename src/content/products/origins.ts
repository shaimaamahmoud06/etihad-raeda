/* Where each product comes from, for the Origin filter on /products (20 Dec 2026).
   The catalogue (sys.raeda.ly) has no origin field, so this list is the source. Add a product by its
   number (the "legacy_id" from the old dashboard, which Supabase keeps too) or, for a product added
   later without one, by its slug. A product in no list shows under "All" only.
   A product whose English name carries a flag (🇳🇱 🇮🇹 🇹🇷 🇨🇳) is picked up without being listed.

   Filled on 20 Dec only from evidence in the catalogue itself, so it is incomplete:
   - Italian: the five items with 🇮🇹 in their name.
   - Turkish: items whose description names Bürosit (a Turkish maker) or says "Made in Turkey".
   - Dutch: the DESSO carpet tiles (DESSO is a Dutch brand).
   - Chinese: nothing in the catalogue says so yet.
   verify: the client should confirm these and supply the rest, Chinese items especially. */

export type OriginKey = "nl" | "it" | "tr" | "cn";

export const productOrigins: Record<OriginKey, (number | string)[]> = {
  /** Dutch: DESSO BLOCKS (357–364), DESSO GREZZO (346, 348, 354, 355). */
  nl: [346, 348, 354, 355, 357, 358, 359, 360, 361, 362, 363, 364],
  /** Italian: flagged in the catalogue (also found automatically; listed so it survives a rename). */
  it: [367, 368, 369, 370, 371],
  /** Turkish: Bürosit / "Made in Turkey" in the description. */
  tr: [129, 176, 202, 203, 204, 205, 207, 208, 210, 213, 214, 215, 216, 218, 251],
  /** Chinese: none known yet. */
  cn: [],
};

/** Flag emoji → origin, for names like "PRATIKO 🇮🇹". */
export const originFlags: Record<string, OriginKey> = {
  "🇳🇱": "nl",
  "🇮🇹": "it",
  "🇹🇷": "tr",
  "🇨🇳": "cn",
};
