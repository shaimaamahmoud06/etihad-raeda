import type { L } from "../types";

/* ════════════════════════════════════════════════════════════════════════════
   ALL PROJECTS: the one list that the homepage, /projects and every gallery read from.
   • Homepage "Selected projects": the ones with `featured` (1, 2, 3 = order shown).
   • /projects: the featured ones first, then the rest in this order.
   • /projects/<slug>: the gallery, `photos` in this order (the first is the large opening photo).

   Photos are resized WebP files in public/projects/<slug>/<id>-sm.webp (900 px wide, for grids
   and galleries) and <id>-lg.webp (2048 px, for the lightbox and the big covers). They are made by
   `npm run photos` from the client's originals (scripts/project-photos.mjs). Originals never go
   into the website.

   To change a cover: set `cover` to another id from that project's `photos`. Nothing else.
   To add a photo: add its camera file name (without .JPG) to `photos`, then run `npm run photos`.
   Files whose name is not a camera number are listed in `sourceFiles` (id → original file name).

   Names: Arabic is the client's folder name. `en` only where an English name already existed in
   the site's content; otherwise it is missing and the Arabic name is shown on /en too (verify).
   Never write dates, sizes, places or other facts here unless the client has confirmed them.
   ════════════════════════════════════════════════════════════════════════════ */

export type ProjectName = { ar: string; en?: string };

export type ProjectEntry = {
  /** The web address: /projects/<slug>. Not a name; it is never shown. */
  slug: string;
  name: ProjectName;
  /** 1, 2 or 3: shown on the homepage in this order. */
  featured?: 1 | 2 | 3;
  /** The id (from `photos`) used as the cover. */
  cover: string;
  /** Which part of the cover stays in view when it is cropped (CSS object-position). */
  coverFocus?: string;
  /** Set to true while the client has not approved the cover yet. */
  coverProvisional?: boolean;
  /** Gallery order. 12–15 photos. */
  photos: string[];
  /** The client's photo folder (inside "Raeda Website Photos"). Only the photo script reads it. */
  sourceFolder: string;
  /** id → original file name, for files that are not named by camera number. */
  sourceFiles?: Record<string, string>;
};

export const projectList: ProjectEntry[] = [
  /* ── Featured ── */
  {
    slug: "united-aviation",
    name: { ar: "شركة المتحدة للطيران" },
    featured: 1,
    cover: "facade",
    coverFocus: "50% 60%",
    photos: [
      "facade", "DSC00069", "DSC00112", "DSC00047", "DSC00006", "DSC00011", "DSC00042", "DSC00123",
      "DSC00114", "DSC00090", "DSC00065", "DSC00003", "DSC00079", "DSC00037", "DSC09994",
    ],
    sourceFolder: "المتحدة للطيران",
    sourceFiles: { facade: "واجهة المبنى - ملونة بدون سيارات 4K.jpg" },
  },
  {
    slug: "derna-administrative-complex",
    name: { ar: "مجمع درنة الإداري" },
    featured: 2,
    cover: "exterior",
    coverFocus: "50% 55%",
    photos: [
      "exterior", "1E3A4461", "1E3A4467", "1E3A4379", "1E3A4410", "1E3A4402", "1E3A4318", "1E3A4343",
      "1E3A4454", "1E3A4321", "1E3A4420", "1E3A4432", "1E3A4471", "1E3A4323", "1E3A4447",
    ],
    sourceFolder: "المجمع الإداري درنة - مضغوطة",
    sourceFiles: { exterior: "المجمع الإداري درنة - نظيفة 4K.jpg" },
  },
  {
    slug: "administrative-city",
    name: { ar: "المدينة الإدارية" },
    featured: 3,
    cover: "DSC05528",
    coverFocus: "50% 70%",
    coverProvisional: true,
    photos: [
      "DSC05528", "DSC05557", "DSC05532", "DSC05536", "DSC05533", "DSC05524", "DSC05513", "DSC05565",
      "DSC05511", "DSC05568", "DSC05572", "DSC05471", "DSC05467", "DSC05489", "DSC05577",
    ],
    sourceFolder: "المدينة الادارية",
  },

  /* ── The rest, in page order ── */
  {
    slug: "telecom-holding",
    name: { ar: "القابضة للاتصالات" },
    cover: "DSC05815",
    photos: [
      "DSC05815", "DSC05818", "DSC05829", "DSC05830", "DSC05860", "DSC05864", "DSC05869", "DSC05848",
      "DSC05846", "DSC05880", "DSC05877", "DSC05878", "DSC05883", "DSC05908", "DSC05826",
    ],
    sourceFolder: "القابضة للاتصالات",
  },
  {
    slug: "security-city-hospitality",
    name: { ar: "مبنى الضيافة - المدينة الأمنية" },
    cover: "DSC04206",
    photos: [
      "DSC04206", "DSC04090", "DSC04094", "DSC04101", "DSC04106", "DSC04107", "DSC04108", "DSC04113",
      "DSC04121", "DSC04126", "DSC04139", "DSC04140", "DSC04160", "DSC04182", "DSC04187",
    ],
    sourceFolder: "مبنى الضيافة - المدينة الأمنية",
  },
  {
    slug: "security-city-minister-palace",
    name: { ar: "قصر الوزير - المدينة الأمنية" },
    cover: "DSC06594",
    photos: [
      "DSC06594", "DSC01918", "DSC01896", "DSC01956", "DSC01961", "DSC06570", "DSC06574", "DSC01938",
      "DSC02004", "DSC01970", "DSC01913", "DSC06602", "DSC06613", "DSC01900", "DSC01987",
    ],
    sourceFolder: "قصر الوزير - المدينة الأمنية",
  },
  {
    slug: "security-city-fish-building",
    name: { ar: "مبنى السمكة - المدينة الأمنية" },
    cover: "DSC07492",
    photos: [
      "DSC07492", "DSC07444", "DSC07446", "DSC07461", "DSC07463", "DSC07471", "DSC07480", "DSC07486",
      "DSC07494", "DSC07499", "DSC07501", "DSC07504", "DSC07519", "DSC07460", "DSC07473",
    ],
    sourceFolder: "مبنى السمكة - المدينة الأمنية",
  },
  {
    slug: "italian-branch",
    name: { ar: "الفرع الإيطالي" },
    cover: "DSC05358",
    photos: [
      "DSC05358", "DSC05352", "DSC05399", "DSC05389", "DSC05436", "DSC05444", "DSC05494", "DSC05508",
      "DSC05418", "DSC05433", "DSC05393", "DSC05410", "DSC05466", "DSC05467", "DSC05361",
    ],
    sourceFolder: "الفرع الإيطالي",
  },
  {
    slug: "foreign-ministry",
    name: { ar: "وزارة الخارجية" },
    cover: "DSC01318",
    photos: [
      "DSC01318", "DSC01319", "DSC01320", "DSC01324", "DSC01333", "DSC01337", "DSC01341", "DSC01346",
      "DSC01360", "DSC01362", "DSC01364", "DSC01368", "DSC01373", "DSC01375", "DSC01376",
    ],
    sourceFolder: "وزارة الخارجية",
  },
  {
    slug: "zawiya-municipality",
    name: { ar: "بلدية الزاوية", en: "Zawiya Centre Municipality" },
    cover: "DSC07130",
    photos: [
      "DSC07130", "DSC07116", "DSC07122", "DSC07123", "DSC07124", "DSC07128", "DSC07160", "DSC07137",
      "DSC07139", "DSC07143", "DSC07144", "DSC07145", "DSC07148", "DSC07151", "DSC07127",
    ],
    sourceFolder: "بلدية الزاوية",
  },
  {
    slug: "public-security-agency",
    name: { ar: "جهاز الأمن العام" },
    cover: "DSC01209",
    photos: [
      "DSC01209", "DSC01197", "DSC01221", "DSC01235", "DSC01232", "DSC01248", "DSC01329", "DSC01335",
      "DSC01339", "DSC00864", "DSC00863", "DSC00067", "DSC00068",
    ],
    sourceFolder: "جهاز الأمن العام",
  },
];

/* ── Page words ── */
export const projects = {
  title: { ar: "المشاريع", en: "Projects" } as L,
  intro: {
    ar: "غرف أثّثناها لجهات حكومية ومؤسسات وأندية في ليبيا، من المخطط الأول إلى يوم التسليم.",
    en: "Rooms we furnished for government bodies, institutions and clubs across Libya, from the first floor plan to the day of handover.",
  } as L,
  featuredLabel: { ar: "مشاريع مختارة", en: "Selected projects" } as L,
  moreLabel: { ar: "مشاريع أخرى", en: "More projects" } as L,
  openGallery: { ar: "افتح المعرض", en: "Open the gallery" } as L,
  back: { ar: "كل المشاريع", en: "All projects" } as L,
  /** {n} = number of photos. */
  photoCount: { ar: "{n} صورة", en: "{n} photos" } as L,
  /** The small italic accent beside a featured name, until the client gives English names. {n} = 01, 02… */
  accent: { ar: "Project {n}", en: "Project {n}" } as L,
  lightbox: {
    close: { ar: "إغلاق", en: "Close" } as L,
    prev: { ar: "الصورة السابقة", en: "Previous photo" } as L,
    next: { ar: "الصورة التالية", en: "Next photo" } as L,
    /** {i} of {n} */
    position: { ar: "{i} من {n}", en: "{i} of {n}" } as L,
    open: { ar: "عرض الصورة {i} بحجم أكبر", en: "View photo {i} larger" } as L,
  },
};

/* ── Helpers ── */
export type ProjectView = ProjectEntry & { count: number };

const withCount = (p: ProjectEntry): ProjectView => ({ ...p, count: p.photos.length });

/** Featured first (by their number), then the rest in list order. */
export const allProjects: ProjectView[] = [
  ...projectList.filter((p) => p.featured).sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0)),
  ...projectList.filter((p) => !p.featured),
].map(withCount);

export const featuredProjects = allProjects.filter((p) => p.featured);
export const otherProjects = allProjects.filter((p) => !p.featured);
export const findProject = (slug: string) => allProjects.find((p) => p.slug === slug);

/** The name to show: the English name on /en when there is one, otherwise the Arabic. */
export const nameIn = (p: ProjectEntry, locale: "ar" | "en") => (locale === "en" && p.name.en ? p.name.en : p.name.ar);
/** True when the shown name is Arabic (for dir/lang and type). */
export const nameIsArabic = (p: ProjectEntry, locale: "ar" | "en") => !(locale === "en" && p.name.en);

/** Where each photo is served. */
export const photoSrc = (slug: string, id: string, size: "sm" | "lg") => `/projects/${slug}/${id.toLowerCase()}-${size}.webp`;
export const PHOTO_WIDTH = { sm: 900, lg: 2048 } as const;
