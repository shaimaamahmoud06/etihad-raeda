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

/* Order decided 12 Dec 2026 (homepage revision): who trusts us → what we built for them → how long
   we've done it → how we think → what you can have → come and see it → talk to us. */
export const chapterOrder = [
  "opening", //       1. Screen 1: the showroom at night (looping film), headline, two buttons.
  "clients", //       2. Two rows of client logos, gliding.
  "selectedWork", //  3. Three projects + "see all projects".
  "generations", //   4. Three Generations, compact.
  "drawing", //       5. Planning & design: the floor plan drawing itself.
  "descent", //       5b. From plan to place: the office in 3D, scroll-scrubbed, with a caption.
  "broadening", //    6. Products & collections, and the way into /products.
  "showroom", //      7. Visit the showroom.
  "closing", //       8. The last word and the two doors.
] as const;

export type ChapterName = (typeof chapterOrder)[number];

/* ── 1. Opening (screen 1) ─────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "1. Opening".
   The film: a 3-second night loop of the showroom, one for wide screens and one for tall
   (phone) screens. Files in public/opening/. The poster is the film's first frame, shown
   instantly while the film loads (and instead of it with reduced motion or Save-Data). */
export const opening = {
  tone: "ink-deep" as Tone,
  film: {
    desktop: { video: "/opening/night-desktop.mp4", poster: "/opening/night-desktop.jpg" },
    phone: { video: "/opening/night-phone.mp4", poster: "/opening/night-phone.jpg" },
  },
  /** Read by screen readers; the film itself is decoration. */
  filmLabel: {
    ar: "واجهة صالة عرض الاتحاد الرائدة ليلاً، بنوافذ مضاءة تُظهر الأثاث في الداخل.",
    en: "The Etihad Raeda showroom at night, its lit windows showing the furniture inside.",
  } as L,
  /** The client's headline (Nov 29). */
  headline: { ar: "نُجهّز المكان… لتبدأ الأفكار العظيمة.", en: "We prepare the space. Great ideas take it from there." } as L,
  /* Nothing else on screen 1 but the headline and the two buttons (9 Dec): no small line, no sub-headline. */
  primary: { label: { ar: "ابدأ مشروعك", en: "Start your project" } as L, href: "/start-a-project" },
  secondary: { label: { ar: "تصفح المنتجات", en: "Browse products" } as L, href: "/products" },
  verify:
    "Headline punctuation: the client wrote «العظيمة .» with a space before the full stop. Shown without it. Is the building in the film their real showroom?" as Verify,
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

/* ── 4. Three Generations (replaces the timeline), compact ─────────────────
   Plain-English brief: docs/HOMEPAGE.md → "4. Three Generations".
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

/* ── 3. Selected projects ──────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "3. Selected projects".
   The projects themselves live in src/content/pages/projects.ts. The homepage shows the ones
   with featured: 1, 2, 3 there, in that order. All of them are on /projects. */
export const selectedWork = {
  /* Dark, so the big names can sit over the photos (Dec 10). Deep ink, to stand apart from
     the ink of "Three generations" just below. */
  tone: "ink-deep" as Tone,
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

/* ── 5. Planning & design (the drawing) ────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "5. Planning & design". The drawing and the 3D office
   below it (5b) are one story: plan → layout → the space seen whole. */
/* 12 Dec revision copy. Needs the copywriter's review. */
export const drawing = {
  tone: "stone" as Tone,
  eyebrow: { ar: "التخطيط والتصميم", en: "Planning & Design" } as L,
  headline: { ar: "لكل مساحة تكوينها الخاص.", en: "Every space has its own composition." } as L,
  intro: {
    ar: "نبدأ بفهم أبعاد المكان وطريقة استخدامه، ثم ندرس توزيع الأثاث والعناصر التي تجعل المساحة متكاملة.",
    en: "We begin by understanding the space and how it will be used, then consider the placement of furniture and the elements that bring it together.",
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
  legend: [
    { ar: "جدار الترافرتين خلف المكتب", en: "Travertine wall behind the desk" },
    { ar: "طاولة اجتماعات لثمانية", en: "Meeting table for eight" },
    { ar: "ركن الجلوس", en: "The lounge corner" },
  ] as L[],
  smallPrint: {
    ar: "مخطط توضيحي أُعيد رسمه من صور المشروع، وليس رسماً هندسياً معتمداً.",
    en: "Indicative plan, redrawn from the project photographs; not a survey drawing.",
  } as L,
  planLabel: {
    ar: "مخطط أرضي لجناح تنفيذي: مكتب، وقاعة اجتماعات، ومكتب مدير، واستقبال.",
    en: "Floor plan of an executive suite: office, meeting room, office manager's room and reception.",
  } as L,
  verify:
    "Ask for the real CAD plan of the executive suite (DSC07444–07522) and permission to show it. Confirm the four steps match how the company works, especially step 04 (is there a formal sign-off?)." as Verify,
};

/* ── 5b. The descent (10 Dec 2026) ─────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "5b. The descent".
   One continuous 3D move, scrubbed by scroll: the office seen from straight above like a plan,
   down through the ceiling, then a walk to the desk. Rendered in the "marble office" project
   (~/marble office, docs/RENDER_PLAN.md). Frames in public/office-descent/v2/ (desktop 1920×1080,
   phone 810×1440, 360 each, transparent AVIF + WebP fallback). A re-render goes in a new folder (v3), so cached
   frames are never mixed with new ones. A short visible caption sits at the top (12 Dec); it
   presents the 3D as the stage after planning, not as the drawn suite above (it is another room). */
export const descent = {
  tone: "stone" as Tone,
  base: "/office-descent/v2",
  caption: { ar: "من المخطط إلى المكان", en: "From plan to place" } as L,
  captionText: {
    ar: "بعد التخطيط، تكتمل الصورة: الأثاث والخامات والضوء، كلٌّ في موضعه.",
    en: "Once the plan is set, the picture is complete: furniture, materials and light, each in its place.",
  } as L,
  /** The animation's accessible description (role="img" on the stage). */
  srText: {
    ar: "مكتب بصورة ثلاثية الأبعاد: تنزل الكاميرا من منظر المخطط عبر السقف، ثم تمشي حتى المكتب.",
    en: "An office in 3D: the camera comes down from the plan view, through the ceiling, and walks to the desk.",
  } as L,
  verify:
    "Is this office a project Etihad Raeda delivered, or its own office? Does the company make 3D visualizations for clients? Until both are known, the caption claims neither. Needs the copywriter's review." as Verify,
};

/* ── 6. Products & collections ─────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "6. Products & collections".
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

/* ── 7. Showroom ───────────────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "7. Showroom". */
export const showroom = {
  tone: "stone" as Tone,
  photo: "storefront" as PhotoName,
  headline: { ar: "لنجد ما يناسب مساحتك.", en: "Find what fits your space." } as L,
  body: {
    ar: "الأثاث الجيد يُختار باللمس. زُرنا في صالة العرض بحي الأندلس، طرابلس.",
    en: "Good furniture is chosen by touch. Visit our showroom in Hay Al-Andalus, Tripoli.",
  } as L,
  details: [
    { ar: "[ساعات العمل]", en: "[hours]", pending: true, verify: "Opening hours." },
    { ar: "قرب جامع الشريف", en: "Near Al-Sharif Mosque" },
  ] as PendingText[],
  directions: { ar: "احصل على الاتجاهات", en: "Get directions" } as L,
  mapTag: { ar: "خريطة صالة العرض · بانتظار الموقع الدقيق", en: "Showroom map · exact pin pending" } as L,
  verify: "Whether the new storefront is separate from Hay Al-Andalus; the exact pin." as Verify,
};

/* ── 8. Closing ───────────────────────────────────────────────────────────
   Plain-English brief: docs/HOMEPAGE.md → "8. Closing". */
export const closing = {
  tone: "ink" as Tone,
  /* 12 Dec: no longer repeats the hero, so the page ends on a step forward. */
  headline: { ar: "مساحتك القادمة تبدأ بحديث.", en: "Your next workspace starts with a conversation." } as L,
  primary: { label: { ar: "ابدأ مشروعك", en: "Start a project" } as L, href: "/start-a-project" },
  whatsappLabel: { ar: "لمكتبك: تواصل عبر واتساب", en: "For your office: message us on WhatsApp" } as L,
};

export const chapterTones: Record<ChapterName, Tone> = {
  opening: opening.tone,
  clients: clients.tone,
  generations: generations.tone,
  selectedWork: selectedWork.tone,
  drawing: drawing.tone,
  descent: descent.tone,
  broadening: broadening.tone,
  showroom: showroom.tone,
  closing: closing.tone,
};
