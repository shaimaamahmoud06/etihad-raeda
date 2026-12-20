import type { L, PendingText, Tone, Verify } from "../types";
import type { PhotoName } from "../photos";
import { featuredProjects, type ProjectView } from "./projects";

/* ════════════════════════════════════════════════════════════════════════════
   THE HOMEPAGE: every section's words, photos, tone and simple settings.

   How to edit (no code knowledge needed):
   • Words: change the text between the quotes. Every line has Arabic (ar) and English (en).
   • Order: move a name up or down in `chapterOrder`. Hide a section: put // in front of its name.
   • Text in [square brackets] with `pending: true` is waiting for the client. It shows in a
     "pending" style until you replace it and delete `pending: true`.
   • `verify:` lines are notes to ourselves. They never show on the site.
   • Numbers are Western (1964, 12,500) in both languages (Nov 29 revision).

   What each section should look like, how it should move and what its words should do is
   written in plain English in docs/HOMEPAGE.md. Write new ideas there first.
   ════════════════════════════════════════════════════════════════════════════ */

/** Every section that exists, shown or not. Hiding one from the page doesn't remove it here. */
export const allChapters = [
  "opening",
  "statement",
  "clients",
  "projectsBanner",
  "selectedWork",
  "generations",
  "drawing",
  "descent",
  "broadening",
  "showroom",
  "closing",
] as const;

export type ChapterName = (typeof allChapters)[number];

/* What the homepage shows, in order. Order decided 12 Dec 2026 (homepage revision): who trusts us →
   what we built for them → how we think → what you can have → come and see it → talk to us.
   Three Generations was taken off the page on 12 Dec (client decision), and Products & collections
   («لمكتبك») on 13 Dec; their words and layouts are kept below. To bring it back, put its line back in. */
export const chapterOrder: readonly ChapterName[] = [
  "opening", //       1. Screen 1: the showroom at night (looping film), two quiet buttons, no headline.
  "statement", //     1b. Who we are: one sentence and three pillars, on the brand blue.
  "clients", //       2. Two rows of client logos, gliding.
  "projectsBanner", // 2b. A full-width photo with «المشاريع» set huge in its empty lower-left floor.
  "selectedWork", //  3. Three projects + "see all projects".
  // "generations", //   Three Generations (hidden 12 Dec).
  "drawing", //       4. Planning & design: the executive office plan.
  "descent", //       4b. From plan to place: the same office in 3D, scroll-scrubbed, with a caption.
  // "broadening", //  5. Products & collections (hidden 13 Dec; the 3D office now carries the products button).
  "showroom", //      6. Visit the showroom.
  "closing", //       7. The last word and the two doors.
];

/* ── 1. Opening (screen 1) ─────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "1. Opening".
   The film (20 Dec 2026): the new showroom building at night with slow clouds, an 8.8-second loop
   (24 fps, 1920×1080, 1.4 MB, no sound). Files in public/opening/sky-desktop.{mp4,jpg}; the poster
   is the film's first frame. Every screen uses this 16:9 file.
   20 Dec: no visible headline any more (client: uncluttered, transparent, classy). The page's h1
   is read by screen readers only. The two actions sit small and glassy in the bottom corner. */
export const opening = {
  tone: "ink-deep" as Tone,
  film: {
    desktop: { video: "/opening/sky-desktop.mp4", poster: "/opening/sky-desktop.jpg" },
  },
  /** Read by screen readers; the film itself is decoration. */
  filmLabel: {
    ar: "واجهة صالة عرض الاتحاد الرائدة ليلاً، بنوافذ مضاءة تُظهر الأثاث في الداخل، والغيوم تمرّ فوقها.",
    en: "The Etihad Raeda showroom at night, its lit windows showing the furniture inside, clouds drifting over it.",
  } as L,
  /** The client's headline (Nov 29). Since 20 Dec shown on tall screens (phones, portrait
      tablets) only, above the two actions; wide screens show the wordmark alone. */
  headline: { ar: "نُجهّز المكان… لتبدأ الأفكار العظيمة.", en: "We prepare the space. Great ideas take it from there." } as L,
  /** The page's h1, for screen readers and search only (not shown since 20 Dec). */
  srTitle: { ar: "الاتحاد الرائدة للأثاث المكتبي، منذ 1964", en: "Etihad Raeda Office Furniture, since 1964" } as L,
  primary: { label: { ar: "ابدأ مشروعك", en: "Start your project" } as L, href: "/start-a-project" },
  secondary: { label: { ar: "تصفح المنتجات", en: "Browse products" } as L, href: "/products" },
  verify:
    "Headline punctuation: the client wrote «العظيمة .» with a space before the full stop. Shown without it. Is the building in the film their real showroom?" as Verify,
};

/* ── 1b. Statement (who we are) ───────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "1b. Statement". Added 12 Dec 2026 from the client's
   layout: one sentence, then three short pillars, on the brand blue (#1C385E).
   Numbers count up once when they come into view; write them as plain digits (2000, not 2,000). */
export const statement = {
  tone: "blue" as Tone,
  /** Read by screen readers as the section's title; not shown. */
  srTitle: { ar: "من نحن", en: "Who we are" } as L,
  text: {
    ar: "الاتحاد الرائدة هي الشريك الذي يتولّى تجهيز مقرّات الشركات والمؤسسات من الفكرة إلى التسليم، مستندةً إلى خبرة أربعة أجيال وأكثر من 2000 مشروع مكتبي.",
    en: "Etihad Raeda is the partner that fits out the headquarters of companies and institutions from idea to handover, drawing on four generations of experience and more than 2000 office projects.",
  } as L,
  pillars: [
    {
      title: { ar: "مسؤولية واحدة", en: "One point of responsibility" } as L,
      line: { ar: "من الفكرة إلى التصميم إلى التنفيذ.", en: "From idea to design to delivery." } as L,
    },
    {
      title: { ar: "خبرة متوارثة", en: "Inherited expertise" } as L,
      line: { ar: "أربعة أجيال في الأثاث المكتبي.", en: "Four generations in office furniture." } as L,
    },
    {
      title: { ar: "سجلّ حافل", en: "A proven record" } as L,
      line: { ar: "أكثر من 2000 مشروع و2500 عميل.", en: "More than 2000 projects and 2500 clients." } as L,
    },
  ],
  verify:
    "Approved by the user 12 Dec 2026: four generations (not three), 2000 projects / 2500 clients, and the English wording. If the hidden Generations section comes back, it must say four." as Verify,
};

/* ── 2. Clients (two-row logo marquee) ─────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "2. Clients".
   The logos and which 14 show here (and in which row) live in src/content/pages/clients.ts.
   All of them are on /clients. */
export const clients = {
  tone: "stone" as Tone,
  eyebrow: { ar: "عملاؤنا", en: "Our clients" } as L,
  /* 12 Dec revision. EN says "major", not "leading" (banned word). */
  headline: {
    ar: "ثقة مؤسسات كبرى عبر ستة عقود.",
    en: "Trusted by major institutions for six decades.",
  } as L,
  /** Seconds for one row to travel its full length once. Bigger = slower. */
  secondsPerLoop: 45,
  /** Link under the rows to the full list. Needs the copywriter's review. */
  all: { label: { ar: "كل عملائنا", en: "All our clients" } as L, href: "/clients" },
};

/* ── Three Generations: NOT ON THE HOMEPAGE since 12 Dec (client decision) ──
   Kept so it can come back: add "generations" to chapterOrder at the top.
   Plain-English brief: docs/HOMEPAGE.md → "Three Generations (hidden)".
   Not from the copy deck: headline and lines need the copywriter's review.
   A generation without `text` shows no line (the third one's line was removed 12 Dec).
   verify: the names, years and story of each generation, and a photo of each. */
export type Generation = { era: PendingText; title: PendingText; text?: PendingText; photo: PhotoName };

export const generations = {
  tone: "ink" as Tone,
  eyebrow: { ar: "منذ 1964", en: "Since 1964" } as L,
  headline: { ar: "ثلاثة أجيال، ومعيار واحد.", en: "Three generations. One standard." } as L,
  pendingTag: { ar: "بانتظار الشركة", en: "Client to supply" } as L,
  items: [
    {
      era: { ar: "1964", en: "1964" },
      title: { ar: "[الجيل الأول: اسم المؤسس]", en: "[First generation: the founder's name]", pending: true },
      text: { ar: "المتجر الأول، شارع عمر المختار، طرابلس.", en: "The first store, Omar Al-Mukhtar Street, Tripoli." },
      photo: "genFirst",
    },
    {
      era: { ar: "[السنوات]", en: "[years]", pending: true },
      title: { ar: "[الجيل الثاني: الاسم]", en: "[Second generation: name]", pending: true },
      text: {
        ar: "[أول عقد حكومي، أو افتتاح المصنع — بانتظار الشركة]",
        en: "[First government contract, or the factory opening — client to supply]",
        pending: true,
      },
      photo: "genSecond",
    },
    {
      era: { ar: "اليوم", en: "Today" },
      title: { ar: "[الجيل الثالث: الاسم]", en: "[Third generation: name]", pending: true },
      photo: "genThird",
    },
  ] as Generation[],
};

/* ── 2b. Projects banner ──────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "2b. Projects banner". Added 13 Dec 2026 (client):
   a project photo, full width and uncropped at every screen size, with one word set large in
   white on the empty carpet at its lower left, editorial style, no box behind it; a faint navy
   fade under the word keeps it readable. Restyled the same day (client): white, lighter, inset. */
export const projectsBanner = {
  tone: "white" as Tone,
  word: { ar: "المشاريع", en: "Projects" } as L,
  photo: {
    /** Made from the client's photo (2000×1333) on 13 Dec. Shown whole at every width. */
    desktop: [960, 1600, 2000].map((w) => ({ src: `/photos/projects-banner/atrium-${w}.webp`, w })),
    alt: {
      ar: "ردهة واسعة بقبة زجاجية وأعمدة بيضاء، مؤثثة بمقاعد جلدية وكرسي أزرق",
      en: "A wide atrium under a glass dome with white columns, furnished with leather lounge chairs and a blue chair",
    } as L,
  },
  verify: "Which project this atrium is, so the photo can link to its gallery." as Verify,
};

/* ── 3. Selected projects ──────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "3. Selected projects".
   The projects themselves live in src/content/pages/projects.ts. The homepage shows the ones
   with featured: 1, 2, 3 there, in that order. All of them are on /projects. */
export const selectedWork = {
  /* White (12 Dec, client): was deep ink. The names still read: they sit over the photos with
     their own scrim. Pure white stands apart from the stone of the Planning section that follows. */
  tone: "white" as Tone,
  /* 12 Dec revision. "Furnished", not "designed": the projects were furnished by Etihad Raeda. */
  headline: { ar: "مساحات جُهّزت لتؤدي دورها.", en: "Spaces furnished for the work they do." } as L,
  /** Short line under the headline, kept small so the projects lead. */
  intro: {
    ar: "من المكاتب التنفيذية وقاعات الاجتماعات إلى المقار والمباني الإدارية، لكل مشروع متطلباته وتفاصيله.",
    en: "From executive offices and meeting rooms to headquarters and administrative buildings, every project has its own requirements and details.",
  } as L,
  allLink: { label: { ar: "جميع المشاريع", en: "See all projects" } as L, href: "/projects" },
  /** How many featured projects the homepage shows. */
  count: 3,
  get items(): ProjectView[] {
    return featuredProjects.slice(0, this.count);
  },
};

/* ── 4. Planning & design (the drawing) ────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "4. Planning & design". The drawing and the 3D office
   below it (4b) are one story: plan → layout → the space seen whole. */
/* 12 Dec revision copy. Needs the copywriter's review. */
export const drawing = {
  tone: "stone" as Tone,
  eyebrow: { ar: "التخطيط والتصميم", en: "Planning & Design" } as L,
  /* 13 Dec (client): speaks to someone furnishing one office, not only institutions. Two lines;
     the second is set slightly larger (Drawing.tsx). Was «لكل مساحة تكوينها الخاص.» */
  headline: { ar: "المعيار الذي نبني به للوزارات", en: "The standard we build to for ministries," } as L,
  headlineSecond: { ar: "بمقاس مكتبك.", en: "to the measure of your office." } as L,
  /** 13 Dec (client), replaces the old intro line. Shown at every width. */
  intro: {
    ar: "أحضِر مقاسات مكتبك، ونرسم مخططه معك قبل أن تختار أي قطعة.",
    en: "Bring your office's measurements, and we'll draw its plan with you before you choose a single piece.",
  } as L,
  steps: [
    {
      title: { ar: "المعاينة", en: "Site survey" },
      text: { ar: "نعاين المساحة ونقيس أبعادها، مع مراعاة الأبواب والنوافذ ومصادر الضوء.", en: "We assess and measure the space, taking note of doors, windows and natural light." },
    },
    {
      title: { ar: "تخطيط المساحة", en: "Space planning" },
      text: { ar: "نحدّد مواقع الأثاث بما يتناسب مع طبيعة العمل والمساحة المتاحة.", en: "We determine furniture placement according to the space and the way it will be used." },
    },
    {
      title: { ar: "توزيع الأثاث", en: "Furniture layout" },
      text: { ar: "نرتّب القطع ومسارات الحركة لتعمل المساحة كوحدة متكاملة.", en: "We arrange each piece and its surrounding circulation to bring the space together." },
    },
    {
      title: { ar: "اعتماد المخطط", en: "Plan approval" },
      text: { ar: "نراجع الأبعاد والتفاصيل معكم قبل بدء التوريد والتنفيذ.", en: "We review dimensions and details with you before furnishing begins." },
    },
  ] as { title: L; text: L }[],
  /* The plan (12 Dec, redrawn): the same executive office as the 3D render below it, drawn as an
     architect's presentation board (components/chapters/drawing/Plan.tsx). Title and legend show
     both languages on both pages, Arabic first, English smaller. */
  planTitle: { ar: "مخطط المكتب التنفيذي", en: "Executive Office Plan" } as L,
  /** Numbered as on the plan: 1 desk zone, 2 seating zone, 3 marble wall. */
  legend: [
    { ar: "المكتب التنفيذي", en: "Executive Desk" },
    { ar: "منطقة الجلوس", en: "Seating Area" },
    { ar: "جدار الرخام", en: "Marble Wall" },
  ] as L[],
  planLabel: {
    ar: "مخطط أرضي لمكتب تنفيذي: المكتب وكرسيّا الزوار وجدار الرخام في طرف، وستة مقاعد حول طاولة قهوة في الطرف الآخر.",
    en: "Floor plan of an executive office: the desk, two visitor chairs and the marble wall at one end, six armchairs around a coffee table at the other.",
  } as L,
  verify:
    "The room's measurements are estimates from photos (the 3D project has no tape measurements). Confirm the four steps match how the company works, especially step 04 (is there a formal sign-off?). Confirm the showroom really draws a plan with walk-in customers who bring measurements (the intro promises it)." as Verify,
};

/* ── 4b. The descent (10 Dec 2026) ─────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "4b. From plan to place".
   One continuous 3D move, scrubbed by scroll: the office seen from straight above like a plan,
   down through the ceiling, then a walk to the desk. Rendered in the "marble office" project
   (~/marble office, docs/RENDER_PLAN.md). Frames in public/office-descent/v2/ (desktop 1920×1080,
   phone 810×1440, 360 rendered, transparent AVIF + WebP fallback). Since 14 Dec the site plays every other
   frame (181: f001, f003 … f359, f360), halving the download (desktop AVIF 16.7 → 8.4 MB, phone 10 → 5.1 MB):
   on the live site the full set took ~45 s at 0.36 MB/s, so early visitors saw the office jump. The full lists
   are kept as manifest.full.json beside each manifest.json. A re-render goes in a new folder (v3), so cached
   frames are never mixed with new ones. A short visible caption sits at the top (12 Dec). Since the
   plan was redrawn (12 Dec) the drawing above is this same room, so "From plan to place" is literal. */
export const descent = {
  tone: "stone" as Tone,
  base: "/office-descent/v2",
  caption: { ar: "من المخطط إلى المكان", en: "From plan to place" } as L,
  captionText: {
    ar: "بعد التخطيط، تكتمل الصورة: الأثاث والخامات والضوء، كلٌّ في موضعه.",
    en: "Once the plan is set, the picture is complete: furniture, materials and light, each in its place.",
  } as L,
  /** Shown over the render late in the scroll (13 Dec, user request): a line on a solid ink panel,
      then a button to /products in the lower part of the screen. */
  line: {
    ar: "كل ما يحتاجه المكتب، من المقعد إلى الأرضية.",
    en: "Everything an office needs, from the chair to the floor.",
  } as L,
  cta: { label: { ar: "تصفّح المنتجات", en: "Browse products" } as L, href: "/products" },
  /** The animation's accessible description (role="img" on the stage). */
  srText: {
    ar: "مكتب بصورة ثلاثية الأبعاد: تنزل الكاميرا من منظر المخطط عبر السقف، ثم تمشي حتى المكتب.",
    en: "An office in 3D: the camera comes down from the plan view, through the ceiling, and walks to the desk.",
  } as L,
  verify:
    "Is this office a project Etihad Raeda delivered, or its own office? Does the company make 3D visualizations for clients? Until both are known, the caption claims neither. Needs the copywriter's review." as Verify,
};

/* ── 5. Products & collections ─────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "5. Products & collections".
   Follows the 3D office: from how a space is composed to the furniture for your own. The chair film
   was deleted (Nov 29); the full-screen photo re-scale that opened it was removed 12 Dec. The
   collections are not matched to the furniture in the 3D render: don't link them as if they were. */
export type Collection = { code: string; name: L; waName: L; line: L; photo: PhotoName };

export const broadening = {
  tone: "stone-deep" as Tone,
  eyebrow: { ar: "لمكتبك", en: "For your office" } as L,
  headline: {
    ar: "اختيارات لمساحات مختلفة.",
    en: "Furniture for different ways of working.",
  } as L,
  body: {
    ar: "قطع أثاث ومجموعات مختارة للمكاتب التنفيذية، ومحطات العمل، ومناطق الاجتماعات والاستقبال.",
    en: "A considered selection for executive offices, workstations, meeting spaces and reception areas.",
  } as L,
  /** The button after the three collections, into the catalogue. */
  link: { label: { ar: "استكشف المنتجات", en: "Explore the products" } as L, href: "/products" },
  whatsappLabel: { ar: "اسأل عن السعر عبر واتساب", en: "Ask for the price on WhatsApp" } as L,
  /** verify: the WhatsApp working hours. */
  note: { ar: "نردّ خلال ساعات العمل، من الأحد إلى الخميس.", en: "We reply during working hours, Sunday to Thursday." } as L,
  /** Codes are placeholders. verify: the consumer line name and the product codes. */
  collections: [
    {
      code: "ER-EX-01",
      name: { ar: "التنفيذي", en: "Executive" },
      waName: { ar: "مجموعة التنفيذي", en: "the Executive collection" },
      line: { ar: "حضور هادئ لمن يتخذ القرار.", en: "A quiet presence for the decision-maker." },
      photo: "collExecutive",
    },
    {
      code: "ER-WS-01",
      name: { ar: "محطات العمل", en: "Workstations" },
      waName: { ar: "مجموعة محطات العمل", en: "the Workstations collection" },
      line: { ar: "ترتيب يُريح العين ويُطيل التركيز.", en: "An organized setting that supports focus." },
      photo: "collWorkstations",
    },
    {
      code: "ER-LA-01",
      name: { ar: "الاستراحة والعزل الصوتي", en: "Lounge & Acoustic" },
      waName: { ar: "مجموعة الاستراحة والعزل الصوتي", en: "the Lounge & Acoustic collection" },
      line: { ar: "مساحة للتفكير وسط الضجيج.", en: "Room to think amid the noise." },
      photo: "collLounge",
    },
  ] as Collection[],
};

/* ── 6. Showroom ───────────────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "6. Showroom". */
export const showroom = {
  tone: "stone" as Tone,
  headline: { ar: "لنجد ما يناسب مساحتك.", en: "Find what fits your space." } as L,
  body: {
    ar: "الأثاث الجيد يُختار باللمس. زُرنا في صالة العرض بحي الأندلس، طرابلس.",
    en: "Good furniture is chosen by touch. Visit our showroom in Hay Al-Andalus, Tripoli.",
  } as L,
  details: [
    { ar: "من 9 صباحًا حتى 10 مساءً", en: "Open 9 am to 10 pm" },
    { ar: "قرب جامع الشريف", en: "Near Al-Sharif Mosque" },
  ] as PendingText[],
  directions: { ar: "احصل على الاتجاهات", en: "Get directions" } as L,
  mapTag: { ar: "خريطة صالة العرض", en: "Showroom map" } as L,
};

/* ── 7. Closing ───────────────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "7. Closing". */
export const closing = {
  tone: "ink" as Tone,
  /* 12 Dec: no longer repeats the hero, so the page ends on a step forward. */
  headline: { ar: "مساحتك القادمة تبدأ بحديث.", en: "Your next workspace starts with a conversation." } as L,
  primary: { label: { ar: "ابدأ مشروعك", en: "Start a project" } as L, href: "/start-a-project" },
  whatsappLabel: { ar: "لمكتبك: تواصل عبر واتساب", en: "For your office: message us on WhatsApp" } as L,
};

export const chapterTones: Record<ChapterName, Tone> = {
  opening: opening.tone,
  statement: statement.tone,
  clients: clients.tone,
  projectsBanner: projectsBanner.tone,
  generations: generations.tone,
  selectedWork: selectedWork.tone,
  drawing: drawing.tone,
  descent: descent.tone,
  broadening: broadening.tone,
  showroom: showroom.tone,
  closing: closing.tone,
};
