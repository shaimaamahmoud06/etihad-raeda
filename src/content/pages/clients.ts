import type { L } from "../types";
import sizes from "./client-logos.json";

/* Every client logo the company supplied (Dec 2026), in the client's own numbering.
   Source: ~/Desktop/Raeda Website Photos/كل شعارات العملاء/<NN> <name>.png.
   `npm run logos` (scripts/client-logos.mjs) trims each one and writes public/logos/<NN>.webp,
   plus its trimmed shape into client-logos.json (used to size logos so they look equally heavy).

   Homepage marquee: the 14 the client picked (~/Desktop/14 homepage logo), set by `home`
   (1 = top row, 2 = bottom row), in the order they appear here.
   /clients: all of them, by group.

   verify: permission to show each organisation's name and logo publicly.
   verify: English names are ours, except where the logo carries one. */

export type ClientGroup = "government" | "finance" | "energy" | "telecom" | "embassies" | "international" | "companies";

export type ClientLogo = {
  id: string;
  name: L;
  group: ClientGroup;
  /** Homepage marquee row, for the 14 picked for the homepage. */
  home?: 1 | 2;
  /** Position within its homepage row (lower first). */
  homeOrder?: number;
};

const list: ClientLogo[] = [
  // Government and public bodies
  { id: "01", group: "government", home: 1, homeOrder: 1, name: { ar: "رئاسة الوزراء", en: "Prime Minister's Office" } },
  { id: "02", group: "government", name: { ar: "المجلس الرئاسي الليبي", en: "Libyan Presidential Council" } },
  { id: "03", group: "government", home: 2, homeOrder: 1, name: { ar: "وزارة الداخلية", en: "Ministry of Interior" } },
  { id: "04", group: "government", name: { ar: "وزارة الخارجية والتعاون الدولي", en: "Ministry of Foreign Affairs and International Cooperation" } },
  { id: "05", group: "government", name: { ar: "مكتب النائب العام", en: "Attorney General's Office" } },
  { id: "06", group: "government", name: { ar: "وزارة المالية", en: "Ministry of Finance" } },
  { id: "07", group: "government", name: { ar: "وزارة الاقتصاد والتجارة", en: "Ministry of Economy and Trade" } },
  { id: "08", group: "government", name: { ar: "وزارة الشباب", en: "Ministry of Youth" } },
  { id: "09", group: "government", name: { ar: "وزارة المواصلات", en: "Ministry of Transport" } },
  { id: "10", group: "government", home: 1, homeOrder: 6, name: { ar: "ديوان المحاسبة", en: "Audit Bureau" } },
  { id: "11", group: "government", name: { ar: "هيئة الرقابة الإدارية", en: "Administrative Control Authority" } },
  { id: "12", group: "government", name: { ar: "مصلحة الضرائب", en: "Tax Authority" } },
  { id: "13", group: "government", name: { ar: "جهاز الأمن الداخلي", en: "Internal Security Agency" } },
  { id: "14", group: "government", name: { ar: "رئاسة أركان القوات البحرية", en: "Naval Forces Chief of Staff" } },
  { id: "15", group: "government", name: { ar: "صندوق التنمية وإعادة إعمار ليبيا", en: "Libya Development and Reconstruction Fund" } },
  { id: "16", group: "government", name: { ar: "جهاز الإسكان والمرافق", en: "Housing and Infrastructure Board" } },
  { id: "17", group: "government", name: { ar: "المركز الوطني لمكافحة الأمراض", en: "National Centre for Disease Control" } },
  { id: "18", group: "government", name: { ar: "بلدية تاجوراء", en: "Tajoura Municipality" } },
  { id: "19", group: "government", name: { ar: "الشركة الوطنية العامة للنقل البحري", en: "General National Maritime Transport Company" } },
  { id: "20", group: "government", name: { ar: "المنطقة الحرة مصراتة", en: "Misurata Free Zone" } },
  // Banks and finance
  { id: "21", group: "finance", home: 1, homeOrder: 2, name: { ar: "مصرف ليبيا المركزي", en: "Central Bank of Libya" } },
  { id: "22", group: "finance", name: { ar: "مصرف الجمهورية", en: "Jumhouria Bank" } },
  { id: "23", group: "finance", name: { ar: "مصرف الوحدة", en: "Wahda Bank" } },
  { id: "24", group: "finance", name: { ar: "مصرف الصحارى", en: "Sahara Bank" } },
  { id: "25", group: "finance", name: { ar: "مصرف التجارة والتنمية", en: "Bank of Commerce and Development" } },
  { id: "26", group: "finance", name: { ar: "مصرف الأندلس", en: "Andalus Bank" } },
  { id: "27", group: "finance", name: { ar: "مصرف اليقين", en: "Yaqeen Bank" } },
  { id: "28", group: "finance", name: { ar: "مصرف إعمار", en: "i.bank" } },
  { id: "29", group: "finance", name: { ar: "مصرف الساحل والصحراء", en: "Sahel-Sahara Bank" } },
  { id: "30", group: "finance", name: { ar: "الصندوق الليبي للاستثمار الداخلي", en: "Libyan Local Investment and Development Fund" } },
  // Oil and energy
  { id: "31", group: "energy", name: { ar: "أكاكوس للعمليات النفطية", en: "Akakus Oil Operations" } },
  { id: "32", group: "energy", name: { ar: "السرير للعمليات النفطية", en: "Sarir Oil Operations" } },
  { id: "33", group: "energy", name: { ar: "المبروك للعمليات النفطية", en: "Mabruk Oil Operations" } },
  { id: "34", group: "energy", name: { ar: "زلاف للاستكشاف وإنتاج وتكرير النفط والغاز", en: "Zallaf Oil and Gas Exploration, Production and Refining" } },
  { id: "35", group: "energy", name: { ar: "إكوينور", en: "Equinor" } },
  // Telecoms and technology
  { id: "36", group: "telecom", home: 2, homeOrder: 2, name: { ar: "القابضة للاتصالات", en: "Libyan Post, Telecommunications and IT Company (LPTIC)" } },
  { id: "37", group: "telecom", home: 1, homeOrder: 3, name: { ar: "ليبيانا", en: "Libyana" } },
  { id: "38", group: "telecom", home: 2, homeOrder: 4, name: { ar: "المدار الجديد", en: "Al-Madar Al-Jadeed" } },
  { id: "39", group: "telecom", name: { ar: "الاتصالات الدولية الليبية", en: "Libyan International Telecom Company (LITC)" } },
  { id: "40", group: "telecom", name: { ar: "الجيل الجديد للتقنية", en: "Aljeel Aljadeed for Technology" } },
  // Embassies
  { id: "41", group: "embassies", home: 2, homeOrder: 3, name: { ar: "سفارة مصر", en: "Embassy of Egypt" } },
  { id: "42", group: "embassies", home: 1, homeOrder: 4, name: { ar: "سفارة إيطاليا", en: "Embassy of Italy" } },
  { id: "43", group: "embassies", home: 2, homeOrder: 5, name: { ar: "سفارة مالطا", en: "Embassy of Malta" } },
  { id: "44", group: "embassies", home: 2, homeOrder: 7, name: { ar: "سفارة قطر", en: "Embassy of Qatar" } },
  // International organisations
  { id: "45", group: "international", home: 1, homeOrder: 5, name: { ar: "الأمم المتحدة", en: "United Nations" } },
  { id: "46", group: "international", name: { ar: "منظمة الصحة العالمية", en: "World Health Organization (WHO)" } },
  { id: "47", group: "international", name: { ar: "يونيسف", en: "UNICEF" } },
  { id: "48", group: "international", name: { ar: "برنامج الأمم المتحدة الإنمائي", en: "UN Development Programme (UNDP)" } },
  { id: "49", group: "international", name: { ar: "مفوضية اللاجئين", en: "UN Refugee Agency (UNHCR)" } },
  { id: "50", group: "international", name: { ar: "أوتشا", en: "UN Office for the Coordination of Humanitarian Affairs (OCHA)" } },
  { id: "51", group: "international", name: { ar: "بعثة يوبام ليبيا", en: "EUBAM Libya" } },
  { id: "52", group: "international", name: { ar: "جهاز العمل الخارجي الأوروبي", en: "European External Action Service (EEAS)" } },
  // Companies
  { id: "53", group: "companies", name: { ar: "كيمونكس", en: "Chemonics" } },
  { id: "54", group: "companies", name: { ar: "ريجس", en: "Regus" } },
  { id: "55", group: "companies", home: 2, homeOrder: 6, name: { ar: "سيكست", en: "Sixt" } },
  { id: "56", group: "companies", name: { ar: "دي إتش إل", en: "DHL" } },
  { id: "57", group: "companies", home: 1, homeOrder: 7, name: { ar: "أرامكس", en: "Aramex" } },
  { id: "58", group: "companies", name: { ar: "هيونداي", en: "Hyundai" } },
  { id: "59", group: "companies", name: { ar: "كيا", en: "Kia" } },
  { id: "60", group: "companies", name: { ar: "أويا للطيران", en: "Fly Oya" } },
  { id: "61", group: "companies", name: { ar: "الخطوط الجوية الليبية المتحدة", en: "Libyan United Airlines" } },
];

export const clientLogos = list;

/** The logo file and its trimmed shape (width / height). */
export function logoOf(c: ClientLogo) {
  const s = (sizes as Record<string, number[]>)[c.id];
  return { src: `/logos/${c.id}.webp`, ratio: s ? s[0] / s[1] : 1 };
}

/** Width and height (px) at which a logo looks as heavy as the others: same area, clamped.
    `base` is the height of a square logo. */
export function logoBox(ratio: number, base: number, maxW = base * 2.6) {
  let h = Math.min(base, base / Math.sqrt(ratio));
  let w = h * ratio;
  if (w > maxW) {
    w = maxW;
    h = w / ratio;
  }
  return { w: Math.round(w), h: Math.round(h) };
}

export const homeRow = (row: 1 | 2) =>
  list.filter((c) => c.home === row).sort((a, b) => (a.homeOrder ?? 0) - (b.homeOrder ?? 0));

export const clientGroups: { key: ClientGroup; label: L }[] = [
  { key: "government", label: { ar: "جهات حكومية وعامة", en: "Government and public bodies" } },
  { key: "finance", label: { ar: "مصارف ومؤسسات مالية", en: "Banks and finance" } },
  { key: "energy", label: { ar: "النفط والطاقة", en: "Oil and energy" } },
  { key: "telecom", label: { ar: "الاتصالات والتقنية", en: "Telecoms and technology" } },
  { key: "embassies", label: { ar: "سفارات", en: "Embassies" } },
  { key: "international", label: { ar: "منظمات دولية", en: "International organisations" } },
  { key: "companies", label: { ar: "شركات", en: "Companies" } },
];

/* The /clients page. Not in copy deck v1: these lines need the copywriter's review. */
export const clientsPage = {
  title: { ar: "عملاؤنا", en: "Our clients" } as L,
  intro: {
    ar: "وزارات ومصارف وسفارات ومنظمات دولية وشركات، جهّزنا مكاتبها على مدى ستة عقود.",
    en: "Ministries, banks, embassies, international organisations and companies whose offices we have furnished over six decades.",
  } as L,
  /** "{n}" is replaced with the number of logos. */
  count: { ar: "{n} جهة", en: "{n} organisations" } as L,
};
