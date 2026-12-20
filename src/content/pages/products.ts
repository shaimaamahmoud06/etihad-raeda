import type { L } from "../types";

/* /products: the page's words. The items themselves come from lib/products/data.ts.
   Heading and intro rewritten 12 Dec 2026 (homepage revision): direct and catalogue-like, and
   deliberately not the same words as the homepage's collections section, which leads here.
   Needs the copywriter's review. Approved CTAs only (brand book). */

export const productsPage = {
  title: { ar: "المنتجات", en: "Products" } as L,
  /** The opening word, drawn big with the chair in front (13 Dec, from the client's
      products-mobile-v3 design). The Arabic is stretched with tatweel (ـ), never letter-spacing;
      screen readers get `title` instead. The chair stands only on the line after «ج», never on a
      letter (13 Dec), so that run is 7 long; the chair's place in products.css (.pp-title-chair)
      is measured for exactly this text: re-measure it if the word changes. */
  display: { ar: "المنــــتــــجـــــــات", en: "Products" } as L,
  heading: {
    ar: "كل ما يحتاجه المكتب، من المقعد إلى الأرضية.",
    en: "Everything an office needs, from the chair to the floor.",
  } as L,
  intro: {
    ar: "تصفّح حسب الفئة، أو ابحث بالاسم أو الرمز، واسأل عن أي قطعة عبر واتساب.",
    en: "Browse by category, search by name or code, and ask about any piece on WhatsApp.",
  } as L,

  /** The category cards, each with a cover from a real product in it. */
  categoriesTitle: { ar: "تصفّح حسب الفئة", en: "Browse by category" } as L,
  /** Card count, by Arabic number form: {n} is the number. */
  pieces: {
    one: { ar: "قطعة واحدة", en: "1 piece" } as L,
    two: { ar: "قطعتان", en: "2 pieces" } as L,
    few: { ar: "{n} قطع", en: "{n} pieces" } as L,
    many: { ar: "{n} قطعة", en: "{n} pieces" } as L,
  },
  /** Screen readers: what pressing a card does. */
  showCategory: { ar: "اعرض قطع فئة {c}", en: "Show the {c} pieces" } as L,
  coverAlt: { ar: "{item}، من فئة {c}", en: "{item}, from {c}" } as L,

  catalogueTitle: { ar: "الكتالوج", en: "The catalogue" } as L,
  all: { ar: "الكل", en: "All" } as L,
  filterLabel: { ar: "الفئات", en: "Categories" } as L,
  /** The Origin filter (20 Dec), in the client's order. Which product is which: content/products/origins.ts. */
  originLabel: { ar: "المنشأ", en: "Origin" } as L,
  origins: [
    { key: "nl", label: { ar: "هولندي", en: "Dutch" } as L },
    { key: "it", label: { ar: "إيطالي", en: "Italian" } as L },
    { key: "tr", label: { ar: "تركي", en: "Turkish" } as L },
    { key: "cn", label: { ar: "صيني", en: "Chinese" } as L },
  ] as const,
  search: { ar: "ابحث بالاسم أو الرمز", en: "Search by name or code" } as L,
  clearSearch: { ar: "مسح البحث", en: "Clear search" } as L,
  /** {shown} of {total} */
  showing: { ar: "{shown} من {total}", en: "{shown} of {total}" } as L,
  /** {n}: how many the button adds. */
  next: { ar: "اعرض {n} قطعة أخرى", en: "Show {n} more pieces" } as L,
  noResults: { ar: "لا توجد قطع تطابق بحثك.", en: "No pieces match your search." } as L,
  reset: { ar: "عرض كل القطع", en: "Show all pieces" } as L,
  empty: { ar: "الكتالوج قيد التحديث.", en: "The catalogue is being updated." } as L,

  code: { ar: "الرمز", en: "Code" } as L,
  category: { ar: "الفئة", en: "Category" } as L,
  /** Confirmed origin only; unknown products show no origin text anywhere. */
  origin: { ar: "المنشأ", en: "Origin" } as L,
  originFilter: { ar: "المنشأ", en: "Origin" } as L,
  allOrigins: { ar: "كل المناشئ", en: "All origins" } as L,
  origins: {
    italian: { ar: "إيطالي", en: "Italian" } as L,
    dutch: { ar: "هولندي", en: "Dutch" } as L,
    turkish: { ar: "تركي", en: "Turkish" } as L,
    chinese: { ar: "صيني", en: "Chinese" } as L,
  },
  ask: { ar: "اسأل على واتساب", en: "Ask on WhatsApp" } as L,
  close: { ar: "إغلاق", en: "Close" } as L,
  prev: { ar: "الصورة السابقة", en: "Previous picture" } as L,
  nextImage: { ar: "الصورة التالية", en: "Next picture" } as L,
  /** {i} of {n} */
  picture: { ar: "الصورة {i} من {n}", en: "Picture {i} of {n}" } as L,
  loading: { ar: "جارٍ التحميل", en: "Loading" } as L,
  failed: { ar: "تعذّر تحميل التفاصيل.", en: "The details could not be loaded." } as L,
  retry: { ar: "حاول مجدداً", en: "Try again" } as L,
  /** Item descriptions are in English only, as in the catalogue. */
  descriptionNote: { ar: "الوصف متوفر بالإنجليزية.", en: "" } as L,

  /** WhatsApp message. {item} name, {code} " (code: X)" or nothing, {link} the item's address. */
  waMessage: {
    ar: "مرحباً، أودّ الاستفسار عن هذه القطعة: {item}{code}. {link}",
    en: "Hello, I'd like to ask about this piece: {item}{code}. {link}",
  } as L,
  waCode: { ar: " (الرمز: {code})", en: " (code: {code})" } as L,
};

/** How many cards show at first, and how many each "show more" adds. */
export const PAGE_SIZE = 24;
