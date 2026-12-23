"use client";

/*
 * Etihad Raeda — full admin dashboard (single-file replacement for
 * src/app/admin/page.tsx; the existing Arabic RTL admin layout.tsx stays).
 *
 * Auth/API contract:
 * - Base URL: NEXT_PUBLIC_RAEDA_API_BASE_URL, default https://api.raeda.ly.
 *   It is a public origin only — never put a secret in a NEXT_PUBLIC_* var.
 * - POST /api/admin/login {email,password} -> {data:{user,csrf_token}} and
 *   sets the Secure HttpOnly session cookie. Every request below sends
 *   credentials:"include"; writes also send X-CSRF-Token.
 * - The CSRF token lives in memory only (React state + ref): never
 *   localStorage/sessionStorage/cookies. After a page reload the session
 *   cookie may still be valid (GET /api/admin/me) but the token is gone, so
 *   we rotate a fresh one via POST /api/admin/csrf before any write.
 * - Lists: GET /api/admin/{categories,products,projects} with
 *   q/page/per_page/is_published/is_featured/category_id -> {data,meta}.
 *   Detail GET /api/admin/{entity}/{id}; product/project detail carries
 *   images[]. Writes POST/PUT/PATCH/DELETE on the same paths.
 * - Gallery: POST /api/admin/{products,projects}/{id}/images
 *   {url,alt_ar,alt_en,is_cover,sort_order};
 *   PATCH/DELETE /api/admin/{product,project}-images/{id}. Projects use their
 *   own editor (ProjectGallery.tsx): also PUT projects/{id}/images/order {ids}
 *   and POST project-images/{id}/replace {url}.
 * - Upload: POST /api/admin/upload (multipart, field "file", max 16MB)
 *   -> {data:{url,path,mime,bytes}}, sent via XMLHttpRequest for progress.
 * - There are deliberately no price fields anywhere in this UI.
 * - The featured project trio (featured_order 1–3) is never touched unless
 *   the user explicitly edits that project, and even then we confirm first.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { ProjectGallery } from "./ProjectGallery";

const API_BASE = (process.env.NEXT_PUBLIC_RAEDA_API_BASE_URL ?? "https://api.raeda.ly").replace(/\/+$/, "");
const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;
const PER_PAGE = 20;

const NAVY = "#0F2038";
const NAVY_2 = "#1C385E";
const OFFWHITE = "#F3F1EC";
const GOLD = "#ECB94F";
const INK = "#17263B";
const MUTED = "#68758A";
const LINE = "#DDD8CC";
const CARD = "#FFFFFF";
const DANGER = "#B42318";
const SUCCESS = "#177245";

/* ------------------------------------------------------------------ types */

type AdminUser = { id: number; email: string; display_name?: string | null; role?: string | null };
type Entity = "products" | "projects" | "categories";
type Tab = "overview" | Entity;
type Row = Record<string, unknown>;
type Meta = { page?: number; per_page?: number; total?: number; last_page?: number; total_pages?: number; pagination?: Row };
type ListResult = { data: Row[]; meta?: Meta };
type Toast = { id: number; kind: "success" | "error" | "info"; text: string };
type ImageRow = {
  id: number;
  url: string;
  thumb_url: string | null;
  alt_ar: string | null;
  alt_en: string | null;
  is_cover: boolean;
  sort_order: number;
};
type FieldKind = "text" | "textarea" | "number" | "checkbox" | "select" | "url";
type FieldDef = {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  ltr?: boolean;
  hint?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  /** Fixed choices for a select; without them a select lists the categories. */
  options?: [string, string][];
};
type FormState = {
  entity: Entity;
  id: number | null;
  values: Record<string, string | boolean>;
  original: string; // JSON snapshot for unsaved-changes detection
};

class ApiError extends Error {
  status: number;
  /** The API's error code, e.g. "gallery_changed". */
  code: string;
  constructor(status: number, message: string, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/* ---------------------------------------------------------------- helpers */

const isObj = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const bool = (v: unknown): boolean => v === true || v === 1 || v === "1" || v === "true";
const fmtNum = (v: unknown): string => {
  const n = num(v);
  return n === null ? "—" : n.toLocaleString("en-US");
};
const rowId = (r: Row): number => num(r.id) ?? 0;
const rowName = (r: Row): string => str(r.name_ar) || str(r.name_en) || str(r.slug) || `#${rowId(r)}`;

function normalizeImage(raw: unknown, index: number): ImageRow | null {
  if (typeof raw === "string") {
    return { id: 0, url: raw, thumb_url: null, alt_ar: null, alt_en: null, is_cover: index === 0, sort_order: index };
  }
  if (!isObj(raw) || !str(raw.url)) return null;
  return {
    id: num(raw.id) ?? 0,
    url: str(raw.url),
    thumb_url: str(raw.thumb_url) || null,
    alt_ar: raw.alt_ar == null ? null : str(raw.alt_ar),
    alt_en: raw.alt_en == null ? null : str(raw.alt_en),
    is_cover: bool(raw.is_cover),
    sort_order: num(raw.sort_order) ?? index,
  };
}

function extractImages(detail: Row): ImageRow[] {
  const raw = Array.isArray(detail.images) ? detail.images : [];
  return raw
    .map((img, i) => normalizeImage(img, i))
    .filter((img): img is ImageRow => img !== null)
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order || a.id - b.id);
}

/** Confirmed origins only — unknown stays empty and is never guessed. */
const ORIGIN_LABEL_AR: Record<string, string> = {
  italian: "إيطالي",
  dutch: "هولندي",
  turkish: "تركي",
  chinese: "صيني",
};

const PRODUCT_FIELDS: FieldDef[] = [
  { key: "category_id", label: "التصنيف", kind: "select", required: true },
  { key: "name_ar", label: "الاسم بالعربية", kind: "text", placeholder: "مثال: كرسي تنفيذي" },
  { key: "name_en", label: "الاسم بالإنجليزية", kind: "text", required: true, ltr: true, placeholder: "Executive Chair" },
  { key: "slug", label: "الرابط المختصر (slug)", kind: "text", required: true, ltr: true, placeholder: "executive-chair", hint: "أحرف إنجليزية صغيرة وأرقام وشرطات فقط." },
  { key: "code", label: "الكود", kind: "text", ltr: true, placeholder: "CH-001" },
  {
    key: "origin",
    label: "المنشأ",
    kind: "select",
    hint: "اتركه «غير معروف» ما لم يكن المنشأ مؤكداً — لا يُخمَّن أبداً.",
    options: [
      ["", "غير معروف (لا يظهر على الموقع)"],
      ["italian", "إيطالي — Italian"],
      ["dutch", "هولندي — Dutch"],
      ["turkish", "تركي — Turkish"],
      ["chinese", "صيني — Chinese"],
    ],
  },
  { key: "description_ar", label: "الوصف بالعربية", kind: "textarea" },
  { key: "description_en", label: "الوصف بالإنجليزية", kind: "textarea", ltr: true },
  { key: "sort_order", label: "ترتيب العرض", kind: "number", hint: "الأصغر يظهر أولاً." },
  { key: "is_available", label: "متوفر", kind: "checkbox" },
  { key: "is_featured", label: "مميز", kind: "checkbox" },
  { key: "is_published", label: "منشور على الموقع", kind: "checkbox" },
];

const PROJECT_FIELDS: FieldDef[] = [
  { key: "name_ar", label: "اسم المشروع بالعربية", kind: "text", required: true },
  { key: "name_en", label: "اسم المشروع بالإنجليزية", kind: "text", ltr: true },
  { key: "slug", label: "الرابط المختصر (slug)", kind: "text", required: true, ltr: true, placeholder: "administrative-city", hint: "أحرف إنجليزية صغيرة وأرقام وشرطات فقط." },
  { key: "description_ar", label: "الوصف بالعربية", kind: "textarea" },
  { key: "description_en", label: "الوصف بالإنجليزية", kind: "textarea", ltr: true },
  { key: "location_ar", label: "الموقع بالعربية", kind: "text" },
  { key: "location_en", label: "الموقع بالإنجليزية", kind: "text", ltr: true },
  { key: "client_ar", label: "العميل بالعربية", kind: "text" },
  { key: "client_en", label: "العميل بالإنجليزية", kind: "text", ltr: true },
  { key: "sector_ar", label: "القطاع بالعربية", kind: "text" },
  { key: "sector_en", label: "القطاع بالإنجليزية", kind: "text", ltr: true },
  { key: "completed_year", label: "سنة الإنجاز", kind: "number", min: 1900, max: 2100, placeholder: "2024" },
  { key: "featured_order", label: "ترتيب التميز (1–3 للثلاثة الرئيسية)", kind: "number", min: 1, hint: "اتركه فارغاً إن لم يكن ضمن المشاريع الثلاثة المميزة في الصفحة الرئيسية." },
  { key: "sort_order", label: "ترتيب العرض", kind: "number", hint: "الأصغر يظهر أولاً." },
  { key: "is_featured", label: "مشروع مميز", kind: "checkbox" },
  { key: "is_published", label: "منشور على الموقع", kind: "checkbox" },
  { key: "seed_note", label: "ملاحظة داخلية (لا تظهر على الموقع)", kind: "textarea" },
];

const CATEGORY_FIELDS: FieldDef[] = [
  { key: "name_ar", label: "الاسم بالعربية", kind: "text" },
  { key: "name_en", label: "الاسم بالإنجليزية", kind: "text", required: true, ltr: true },
  { key: "slug", label: "الرابط المختصر (slug)", kind: "text", required: true, ltr: true, placeholder: "office-chairs", hint: "أحرف إنجليزية صغيرة وأرقام وشرطات فقط." },
  { key: "image_url", label: "رابط صورة التصنيف", kind: "url", ltr: true },
  { key: "sort_order", label: "ترتيب العرض", kind: "number", hint: "الأصغر يظهر أولاً." },
  { key: "is_published", label: "منشور على الموقع", kind: "checkbox" },
];

const FIELDS: Record<Entity, FieldDef[]> = {
  products: PRODUCT_FIELDS,
  projects: PROJECT_FIELDS,
  categories: CATEGORY_FIELDS,
};
const ENTITY_LABEL: Record<Entity, { one: string; many: string }> = {
  products: { one: "منتج", many: "المنتجات" },
  projects: { one: "مشروع", many: "المشاريع" },
  categories: { one: "تصنيف", many: "التصنيفات" },
};
const NUMBER_KEYS = new Set(["category_id", "sort_order", "featured_order", "completed_year"]);

function blankValues(entity: Entity): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {};
  for (const f of FIELDS[entity]) {
    values[f.key] = f.kind === "checkbox" ? f.key === "is_published" || f.key === "is_available" : f.key === "sort_order" ? "0" : "";
  }
  return values;
}

function valuesFromRow(entity: Entity, row: Row): Record<string, string | boolean> {
  const values = blankValues(entity);
  for (const f of FIELDS[entity]) {
    if (f.kind === "checkbox") values[f.key] = bool(row[f.key]);
    else values[f.key] = row[f.key] === null || row[f.key] === undefined ? "" : str(row[f.key]);
  }
  // Product detail may nest the category instead of a flat category_id.
  if (entity === "products" && !values.category_id && isObj(row.category)) {
    values.category_id = str(row.category.id);
  }
  return values;
}

function buildPayload(entity: Entity, values: Record<string, string | boolean>): Row {
  const payload: Row = {};
  for (const f of FIELDS[entity]) {
    const v = values[f.key];
    if (f.kind === "checkbox") payload[f.key] = Boolean(v);
    else if (NUMBER_KEYS.has(f.key)) payload[f.key] = v === "" || v === undefined ? null : Number(v);
    else payload[f.key] = typeof v === "string" && v.trim() !== "" ? v.trim() : null;
  }
  return payload;
}

function validateForm(entity: Entity, values: Record<string, string | boolean>): string | null {
  for (const f of FIELDS[entity]) {
    if (f.required && (values[f.key] === "" || values[f.key] === undefined)) return `حقل «${f.label}» مطلوب.`;
  }
  const slug = str(values.slug);
  if (slug && !/^[a-z0-9][a-z0-9-]*$/.test(slug)) return "الرابط المختصر (slug) يجب أن يكون أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط.";
  const year = str(values.completed_year);
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2100)) return "سنة الإنجاز يجب أن تكون سنة صحيحة مثل 2024.";
  const featuredOrder = str(values.featured_order);
  if (featuredOrder && (!/^\d+$/.test(featuredOrder) || Number(featuredOrder) < 1)) return "ترتيب التميز يجب أن يكون رقماً صحيحاً أكبر من صفر، أو فارغاً.";
  return null;
}

/* ------------------------------------------------------------------ styles */

const S: Record<string, CSSProperties> = {
  page: { minHeight: "100vh", background: OFFWHITE, color: INK, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  shell: { display: "flex", alignItems: "stretch", minHeight: "100vh" },
  sidebar: { width: 248, flexShrink: 0, background: `linear-gradient(180deg, ${NAVY} 0%, ${NAVY_2} 100%)`, color: "#fff", padding: "26px 18px", display: "flex", flexDirection: "column", gap: 8 },
  brand: { fontSize: 21, fontWeight: 800, lineHeight: 1.35 },
  brandSub: { fontSize: 12.5, color: "rgba(255,255,255,.72)", marginTop: 4 },
  goldRule: { width: 44, height: 3, background: GOLD, borderRadius: 99, margin: "14px 0 18px" },
  navBtn: { display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", textAlign: "right", background: "transparent", color: "rgba(255,255,255,.88)", border: "1px solid transparent", borderRadius: 12, padding: "11px 14px", fontSize: 15, cursor: "pointer", fontFamily: "inherit" },
  navBtnActive: { background: "rgba(236,185,79,.16)", borderColor: "rgba(236,185,79,.55)", color: "#fff", fontWeight: 700 },
  main: { flex: 1, minWidth: 0, padding: "26px clamp(16px, 3.5vw, 40px) 64px" },
  topbar: { display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", marginBottom: 22 },
  h1: { fontSize: 27, margin: 0, color: NAVY, fontWeight: 800 },
  sub: { color: MUTED, marginTop: 5, fontSize: 14 },
  card: { background: CARD, border: `1px solid ${LINE}`, borderRadius: 18, padding: 20, boxShadow: "0 10px 30px rgba(15,32,56,.06)" },
  btn: { background: NAVY, color: "#fff", border: `1px solid ${NAVY}`, borderRadius: 11, padding: "9px 16px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
  btnGold: { background: GOLD, color: NAVY, border: `1px solid ${GOLD}`, borderRadius: 11, padding: "9px 16px", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" },
  btnGhost: { background: "#fff", color: NAVY, border: `1px solid ${LINE}`, borderRadius: 11, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" },
  btnDanger: { background: "#fff", color: DANGER, border: "1px solid #F0C6C2", borderRadius: 11, padding: "8px 14px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
  btnSmall: { padding: "6px 11px", fontSize: 13, borderRadius: 9 },
  input: { width: "100%", boxSizing: "border-box", border: `1px solid ${LINE}`, borderRadius: 11, padding: "10px 12px", fontSize: 14.5, background: "#fff", color: INK, fontFamily: "inherit" },
  label: { display: "grid", gap: 6, fontSize: 13.5, fontWeight: 700, color: NAVY },
  hint: { fontSize: 12, color: MUTED, fontWeight: 400 },
  toolbar: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end", marginBottom: 16 },
  tableWrap: { overflowX: "auto", border: `1px solid ${LINE}`, borderRadius: 16, background: "#fff" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 760, fontSize: 14 },
  th: { textAlign: "right", padding: "12px 14px", background: "#F8F6F0", color: NAVY, fontSize: 12.5, borderBottom: `1px solid ${LINE}`, whiteSpace: "nowrap" },
  td: { padding: "11px 14px", borderBottom: "1px solid #EEE9DC", verticalAlign: "middle" },
  thumb: { width: 56, height: 44, objectFit: "cover", borderRadius: 9, border: `1px solid ${LINE}`, background: OFFWHITE, display: "block" },
  thumbEmpty: { width: 56, height: 44, borderRadius: 9, border: `1px dashed ${LINE}`, background: OFFWHITE, display: "grid", placeItems: "center", color: MUTED, fontSize: 11 },
  badge: { display: "inline-block", padding: "3px 10px", borderRadius: 99, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 },
  statCard: { background: `linear-gradient(145deg, ${NAVY}, ${NAVY_2})`, color: "#fff", borderRadius: 18, padding: 20, border: "1px solid rgba(236,185,79,.35)" },
  statNum: { fontSize: 34, fontWeight: 800, color: GOLD, lineHeight: 1.1 },
  toastWrap: { position: "fixed", bottom: 18, insetInlineStart: 18, zIndex: 60, display: "grid", gap: 10, maxWidth: "min(92vw, 420px)" },
  empty: { padding: "42px 20px", textAlign: "center", color: MUTED },
  errorBox: { background: "#FEF3F2", border: "1px solid #F0C6C2", color: DANGER, borderRadius: 14, padding: "14px 16px", display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center" },
  ltr: { direction: "ltr", textAlign: "left" },
  progressOuter: { height: 9, background: "#E9E3D4", borderRadius: 99, overflow: "hidden" },
  progressInner: { height: "100%", background: GOLD, borderRadius: 99, transition: "width .2s ease" },
};

const RESPONSIVE_CSS = `
  .raeda-sidebar { position: sticky; top: 0; height: 100vh; overflow-y: auto; }
  .raeda-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .raeda-form-wide { grid-column: 1 / -1; }
  .raeda-gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; }
  button:disabled { opacity: .55; cursor: not-allowed !important; }
  input:focus, select:focus, textarea:focus, button:focus-visible, a:focus-visible {
    outline: 2px solid ${GOLD}; outline-offset: 2px;
  }
  @media (max-width: 860px) {
    .raeda-shell { flex-direction: column; }
    .raeda-sidebar { position: static; height: auto; width: auto !important; padding: 18px 16px !important; }
    .raeda-nav { display: flex; flex-wrap: wrap; gap: 8px; }
    .raeda-nav button { width: auto !important; flex: 1 1 40%; }
    .raeda-form-grid { grid-template-columns: 1fr; }
    .raeda-login-grid { grid-template-columns: 1fr !important; }
  }
`;

function Badge({ tone, children }: { tone: "green" | "gray" | "gold" | "navy"; children: ReactNode }) {
  const colors = {
    green: { background: "#E7F4EC", color: SUCCESS },
    gray: { background: "#EEF0F3", color: MUTED },
    gold: { background: "#FCF0D3", color: "#8A6410" },
    navy: { background: "#E4EAF2", color: NAVY_2 },
  }[tone];
  return <span style={{ ...S.badge, ...colors }}>{children}</span>;
}

function PublishedBadge({ value }: { value: unknown }) {
  return bool(value) ? <Badge tone="green">منشور</Badge> : <Badge tone="gray">غير منشور</Badge>;
}

/* ------------------------------------------------------------- pagination */

function Pagination({ meta, page, onPage, disabled }: { meta: Meta; page: number; onPage: (p: number) => void; disabled?: boolean }) {
  const total = meta.total ?? 0;
  const perPage = meta.per_page ?? PER_PAGE;
  const last = meta.last_page ?? meta.total_pages ?? Math.max(1, Math.ceil(total / Math.max(1, perPage)));
  if (total === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", marginTop: 16 }}>
      <span style={{ color: MUTED, fontSize: 13.5 }}>
        صفحة {fmtNum(page)} من {fmtNum(last)} — الإجمالي {fmtNum(total)}
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" style={S.btnGhost} disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>السابق</button>
        <button type="button" style={S.btnGhost} disabled={disabled || page >= last} onClick={() => onPage(page + 1)}>التالي</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- gallery manager */

type GalleryProps = {
  entity: "products";
  ownerId: number;
  images: ImageRow[];
  addImage: (payload: Row) => Promise<void>;
  patchImage: (imageId: number, payload: Row) => Promise<void>;
  deleteImage: (imageId: number) => Promise<void>;
  uploadFile: (file: File, onProgress: (pct: number) => void) => Promise<string>;
  onChanged: () => Promise<void>;
  notify: (kind: Toast["kind"], text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

type ImageDrafts = Record<number, { alt_ar: string; alt_en: string; sort_order: string }>;

function draftsFor(images: ImageRow[]): ImageDrafts {
  const next: ImageDrafts = {};
  for (const img of images) next[img.id] = { alt_ar: img.alt_ar ?? "", alt_en: img.alt_en ?? "", sort_order: String(img.sort_order) };
  return next;
}

function GalleryManager(props: GalleryProps) {
  const { images, notify, onDirtyChange } = props;
  const [drafts, setDrafts] = useState<ImageDrafts>(() => draftsFor(images));
  // When a new image list arrives, start the drafts again from it. Done while rendering (React's
  // "adjust state when a prop changes" pattern), not in an effect, so there is no extra render
  // with stale drafts. The dirty flag below is recomputed from these drafts.
  const [draftsSource, setDraftsSource] = useState(images);
  if (images !== draftsSource) {
    setDraftsSource(images);
    setDrafts(draftsFor(images));
  }
  const [busy, setBusy] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newAltAr, setNewAltAr] = useState("");
  const [newAltEn, setNewAltEn] = useState("");
  const [newCover, setNewCover] = useState(false);
  const [newOrder, setNewOrder] = useState("");
  const [uploadState, setUploadState] = useState<{ name: string; pct: number; index: number; total: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const draftDirty = useCallback(
    (img: ImageRow): boolean => {
      const d = drafts[img.id];
      if (!d) return false;
      return d.alt_ar !== (img.alt_ar ?? "") || d.alt_en !== (img.alt_en ?? "") || d.sort_order !== String(img.sort_order);
    },
    [drafts],
  );

  useEffect(() => {
    onDirtyChange(images.some(draftDirty) || newUrl.trim() !== "");
  }, [images, draftDirty, newUrl, onDirtyChange]);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    try {
      await action();
      await props.onChanged();
      notify("success", success);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  async function onAddUrl(e: FormEvent) {
    e.preventDefault();
    const url = newUrl.trim();
    if (!/^(https:\/\/|\/)/.test(url)) {
      notify("error", "رابط الصورة يجب أن يبدأ بـ https:// أو يكون مساراً يبدأ بـ /.");
      return;
    }
    await run(async () => {
      await props.addImage({
        url,
        alt_ar: newAltAr.trim() || null,
        alt_en: newAltEn.trim() || null,
        is_cover: newCover,
        sort_order: newOrder === "" ? images.length : Number(newOrder),
      });
      setNewUrl(""); setNewAltAr(""); setNewAltEn(""); setNewCover(false); setNewOrder("");
    }, "أُضيفت الصورة إلى المعرض.");
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    for (const file of list) {
      if (file.size > MAX_UPLOAD_BYTES) {
        notify("error", `الصورة «${file.name}» أكبر من الحد الأقصى 16MB.`);
        return;
      }
      if (file.type && !file.type.startsWith("image/")) {
        notify("error", `الملف «${file.name}» ليس صورة.`);
        return;
      }
    }
    setBusy(true);
    try {
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        setUploadState({ name: file.name, pct: 0, index: i + 1, total: list.length });
        const url = await props.uploadFile(file, (pct) =>
          setUploadState({ name: file.name, pct, index: i + 1, total: list.length }),
        );
        await props.addImage({
          url,
          alt_ar: null,
          alt_en: null,
          is_cover: images.length === 0 && i === 0,
          sort_order: images.length + i,
        });
      }
      await props.onChanged();
      notify("success", list.length === 1 ? "رُفعت الصورة وأُضيفت إلى المعرض." : `رُفعت ${fmtNum(list.length)} صور وأُضيفت إلى المعرض.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "فشل رفع الصورة.");
      await props.onChanged().catch(() => undefined);
    } finally {
      setUploadState(null);
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <section style={{ ...S.card, marginTop: 20 }} aria-label="معرض الصور">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0, color: NAVY, fontSize: 18 }}>معرض الصور</h3>
          <p style={{ ...S.sub, marginBottom: 0 }}>
            {images.length === 0 ? "لا صور بعد." : `${fmtNum(images.length)} صورة — صورة الغلاف تظهر أولاً في القوائم.`}
          </p>
        </div>
        <Badge tone="navy">الحد الأقصى للرفع: 16MB للصورة</Badge>
      </div>

      <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
        <div style={{ border: `1px dashed ${LINE}`, borderRadius: 14, padding: 16, background: "#FBFAF6" }}>
          <label style={S.label}>
            رفع صور من الجهاز
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              onChange={(e) => void onFiles(e.target.files)}
              style={{ fontSize: 14 }}
            />
            <span style={S.hint}>يمكن اختيار أكثر من صورة. أول صورة تُرفع لعنصر بلا صور تصبح الغلاف تلقائياً.</span>
          </label>
          {uploadState && (
            <div style={{ marginTop: 12 }} role="status" aria-live="polite">
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: MUTED, marginBottom: 6 }}>
                <span style={S.ltr}>{uploadState.name}</span>
                <span>{fmtNum(uploadState.index)}/{fmtNum(uploadState.total)} — {fmtNum(uploadState.pct)}%</span>
              </div>
              <div style={S.progressOuter}><div style={{ ...S.progressInner, width: `${uploadState.pct}%` }} /></div>
            </div>
          )}
        </div>

        <form onSubmit={onAddUrl} style={{ border: `1px solid ${LINE}`, borderRadius: 14, padding: 16 }}>
          <div className="raeda-form-grid">
            <label style={{ ...S.label, gridColumn: "1 / -1" }}>
              أو إضافة صورة برابط
              <input style={{ ...S.input, ...S.ltr }} dir="ltr" type="url" placeholder="https://…" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
            </label>
            <label style={S.label}>
              النص البديل بالعربية
              <input style={S.input} value={newAltAr} onChange={(e) => setNewAltAr(e.target.value)} />
            </label>
            <label style={S.label}>
              النص البديل بالإنجليزية
              <input style={{ ...S.input, ...S.ltr }} dir="ltr" value={newAltEn} onChange={(e) => setNewAltEn(e.target.value)} />
            </label>
            <label style={S.label}>
              ترتيب العرض
              <input style={S.input} type="number" value={newOrder} onChange={(e) => setNewOrder(e.target.value)} placeholder={String(images.length)} />
            </label>
            <label style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 14, fontWeight: 600, color: NAVY }}>
              <input type="checkbox" checked={newCover} onChange={(e) => setNewCover(e.target.checked)} />
              تعيينها صورة غلاف
            </label>
          </div>
          <button type="submit" style={{ ...S.btnGhost, marginTop: 14 }} disabled={busy || newUrl.trim() === ""}>إضافة الرابط إلى المعرض</button>
        </form>
      </div>

      {images.length > 0 && (
        <div className="raeda-gallery-grid" style={{ marginTop: 18 }}>
          {images.map((img) => {
            const d = drafts[img.id] ?? { alt_ar: img.alt_ar ?? "", alt_en: img.alt_en ?? "", sort_order: String(img.sort_order) };
            const setDraft = (patch: Partial<typeof d>) => setDrafts((prev) => ({ ...prev, [img.id]: { ...d, ...patch } }));
            return (
              <article key={`${img.id}-${img.url}`} style={{ border: `1px solid ${img.is_cover ? GOLD : LINE}`, borderRadius: 15, overflow: "hidden", background: "#fff" }}>
                {/* Plain <img>: admin thumbnails come from arbitrary API URLs. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt_ar || img.alt_en || ""} style={{ width: "100%", height: 150, objectFit: "cover", display: "block", background: OFFWHITE }} loading="lazy" />
                <div style={{ padding: 13, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    {img.is_cover ? <Badge tone="gold">صورة الغلاف</Badge> : <Badge tone="gray">صورة معرض</Badge>}
                    <a href={img.url} target="_blank" rel="noreferrer" style={{ fontSize: 12.5, color: NAVY_2 }}>فتح الأصل</a>
                  </div>
                  <span style={{ ...S.ltr, fontSize: 11.5, color: MUTED, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={img.url}>{img.url}</span>
                  {img.id > 0 ? (
                    <>
                      <label style={S.label}>
                        النص البديل بالعربية
                        <input style={S.input} value={d.alt_ar} onChange={(e) => setDraft({ alt_ar: e.target.value })} />
                      </label>
                      <label style={S.label}>
                        النص البديل بالإنجليزية
                        <input style={{ ...S.input, ...S.ltr }} dir="ltr" value={d.alt_en} onChange={(e) => setDraft({ alt_en: e.target.value })} />
                      </label>
                      <label style={S.label}>
                        ترتيب العرض
                        <input style={S.input} type="number" value={d.sort_order} onChange={(e) => setDraft({ sort_order: e.target.value })} />
                      </label>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                        <button
                          type="button" style={{ ...S.btn, ...S.btnSmall }} disabled={busy || !draftDirty(img)}
                          onClick={() => void run(() => props.patchImage(img.id, {
                            alt_ar: d.alt_ar.trim() || null,
                            alt_en: d.alt_en.trim() || null,
                            sort_order: d.sort_order === "" ? 0 : Number(d.sort_order),
                          }), "حُفظت بيانات الصورة.")}
                        >حفظ</button>
                        {!img.is_cover && (
                          <button
                            type="button" style={{ ...S.btnGhost, ...S.btnSmall }} disabled={busy}
                            onClick={() => void run(() => props.patchImage(img.id, { is_cover: true }), "عُيّنت صورة غلاف.")}
                          >تعيين كغلاف</button>
                        )}
                        <button
                          type="button" style={{ ...S.btnDanger, ...S.btnSmall }} disabled={busy}
                          onClick={() => {
                            if (window.confirm("حذف هذه الصورة من المعرض نهائياً؟")) {
                              void run(() => props.deleteImage(img.id), "حُذفت الصورة.");
                            }
                          }}
                        >حذف</button>
                      </div>
                    </>
                  ) : (
                    <p style={{ ...S.hint, margin: 0 }}>هذه الصورة بلا معرّف من الخادم، فلا يمكن تعديلها أو حذفها من هنا.</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------------- main page */

type ListState = { rows: Row[]; meta: Meta; loading: boolean; error: string | null };
const EMPTY_LIST: ListState = { rows: [], meta: {}, loading: false, error: null };

export default function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginMessage, setLoginMessage] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [overview, setOverview] = useState<Row | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [health, setHealth] = useState<string | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<Row[]>([]);
  const [lists, setLists] = useState<Record<Entity, ListState>>({ products: EMPTY_LIST, projects: EMPTY_LIST, categories: EMPTY_LIST });
  const [productFilters, setProductFilters] = useState({ q: "", category_id: "", origin: "", is_published: "", is_featured: "", page: 1 });
  const [projectFilters, setProjectFilters] = useState({ q: "", is_published: "", is_featured: "", page: 1 });
  const [categoryFilters, setCategoryFilters] = useState({ q: "", is_published: "", page: 1 });
  const [form, setForm] = useState<FormState | null>(null);
  const [formImages, setFormImages] = useState<ImageRow[]>([]);
  const [originalRow, setOriginalRow] = useState<Row | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [galleryDirty, setGalleryDirty] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  const csrfRef = useRef<string | null>(null);
  const userRef = useRef<AdminUser | null>(null);
  const toastId = useRef(0);
  userRef.current = user;

  const notify = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6000);
  }, []);

  const dirty = useMemo(
    () => Boolean(form && (JSON.stringify(form.values) !== form.original || galleryDirty)),
    [form, galleryDirty],
  );
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const confirmDiscard = useCallback((): boolean => {
    if (!dirtyRef.current) return true;
    return window.confirm("لديك تغييرات غير محفوظة. هل تريد المغادرة دون حفظ؟");
  }, []);

  /* ------------------------------------------------------------ API layer */

  const expireSession = useCallback(() => {
    csrfRef.current = null;
    setUser(null);
    setForm(null);
    setGalleryDirty(false);
    setTab("overview");
    setLoginMessage("انتهت جلستك أو لم تعد صالحة. سجّل الدخول مجدداً للمتابعة.");
  }, []);

  const requestRaw = useCallback(
    async (path: string, init: Omit<RequestInit, "headers"> = {}, opts: { skipExpire?: boolean } = {}): Promise<{ data: unknown; meta?: Meta }> => {
      const method = (init.method ?? "GET").toUpperCase();
      const isWrite = method !== "GET";
      let res: Response;
      try {
        res = await fetch(`${API_BASE}${path}`, {
          ...init,
          method,
          credentials: "include",
          headers: {
            accept: "application/json",
            ...(init.body ? { "content-type": "application/json" } : {}),
            ...(isWrite && csrfRef.current ? { "x-csrf-token": csrfRef.current } : {}),
          },
        });
      } catch {
        throw new ApiError(0, "تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مجدداً.");
      }
      const body = (await res.json().catch(() => null)) as
        | { data?: unknown; meta?: Meta; error?: { message?: string; code?: string }; message?: string }
        | null;
      if (!res.ok) {
        const message = body?.error?.message ?? body?.message ?? `حدث خطأ من الخادم (HTTP ${res.status}).`;
        if (res.status === 401 && userRef.current && !opts.skipExpire) expireSession();
        throw new ApiError(res.status, message, body?.error?.code);
      }
      // Tolerate both the {data,meta} envelope and a bare payload.
      const metaRaw = isObj(body?.meta) ? body.meta : undefined;
      const metaSrc: Row = metaRaw && isObj(metaRaw.pagination) ? { ...metaRaw, ...metaRaw.pagination } : (metaRaw ?? {});
      const meta: Meta = {
        page: num(metaSrc.page) ?? undefined,
        per_page: num(metaSrc.per_page) ?? undefined,
        total: num(metaSrc.total) ?? undefined,
        last_page: num(metaSrc.last_page) ?? undefined,
        total_pages: num(metaSrc.total_pages) ?? undefined,
      };
      return { data: body && "data" in body ? body.data : body, meta };
    },
    [expireSession],
  );

  const ensureCsrf = useCallback(async (): Promise<string> => {
    if (csrfRef.current) return csrfRef.current;
    // After a reload the cookie survives but the in-memory token does not:
    // rotate a fresh token from the session before attempting any write.
    const { data } = await requestRaw("/api/admin/csrf", { method: "POST", body: "{}" });
    const token = isObj(data) ? str(data.csrf_token) : "";
    if (!token) throw new ApiError(401, "تعذّر تجديد جلسة التعديل. سجّل الدخول مجدداً.");
    csrfRef.current = token;
    return token;
  }, [requestRaw]);

  const api = useCallback(
    async (path: string, init: Omit<RequestInit, "headers"> = {}, opts: { skipExpire?: boolean } = {}): Promise<{ data: unknown; meta?: Meta }> => {
      const method = (init.method ?? "GET").toUpperCase();
      if (method !== "GET" && path !== "/api/admin/login" && path !== "/api/admin/csrf") {
        await ensureCsrf();
      }
      return requestRaw(path, init, opts);
    },
    [ensureCsrf, requestRaw],
  );

  const apiData = useCallback(
    async <T,>(path: string, init: Omit<RequestInit, "headers"> = {}, opts: { skipExpire?: boolean } = {}): Promise<T> => {
      const { data } = await api(path, init, opts);
      return data as T;
    },
    [api],
  );

  const uploadFile = useCallback(
    async (file: File, onProgress: (pct: number) => void): Promise<string> => {
      if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(422, `الصورة «${file.name}» أكبر من الحد الأقصى 16MB.`);
      const token = await ensureCsrf();
      return new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API_BASE}/api/admin/upload`);
        xhr.withCredentials = true;
        xhr.setRequestHeader("accept", "application/json");
        xhr.setRequestHeader("x-csrf-token", token);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
        };
        xhr.onerror = () => reject(new ApiError(0, "تعذّر الاتصال بالخادم أثناء الرفع."));
        xhr.onload = () => {
          type UploadBody = { data?: Row; error?: { message?: string }; message?: string };
          let body: UploadBody | null = null;
          try { body = JSON.parse(xhr.responseText) as UploadBody; } catch { body = null; }
          if (xhr.status === 401 && userRef.current) expireSession();
          if (xhr.status < 200 || xhr.status >= 300) {
            reject(new ApiError(xhr.status, body?.error?.message ?? body?.message ?? `فشل الرفع (HTTP ${xhr.status}).`));
            return;
          }
          const uploadData: Row | null = isObj(body?.data) ? body.data : isObj(body) ? (body as Row) : null;
          const url = uploadData ? str(uploadData.url) : "";
          if (!url) reject(new ApiError(xhr.status, "رفع الخادم الملف لكنه لم يُرجع رابطه."));
          else resolve(url);
        };
        const formData = new FormData();
        formData.append("file", file);
        xhr.send(formData);
      });
    },
    [ensureCsrf, expireSession],
  );

  /* --------------------------------------------------------------- loaders */

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await apiData<Row>("/api/admin/overview");
      setOverview(isObj(data) ? data : {});
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : "تعذّر تحميل نظرة عامة.");
    } finally {
      setOverviewLoading(false);
    }
    // Health is best-effort and independent of the overview payload.
    try {
      const res = await fetch(`${API_BASE}/api/health`, { credentials: "include", headers: { accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as { data?: Row; status?: string } | null;
      const healthData = isObj(body?.data) ? body.data : null;
      const status = (healthData ? str(healthData.status) : "") || str(body?.status);
      setHealth(res.ok ? status || "ok" : `HTTP ${res.status}`);
    } catch {
      setHealth("غير متاح");
    }
  }, [apiData]);

  const loadCategoryOptions = useCallback(async () => {
    try {
      const all: Row[] = [];
      for (let page = 1; page <= 20; page++) {
        const { data, meta } = await api(`/api/admin/categories?page=${page}&per_page=100`);
        const rows = Array.isArray(data) ? (data as Row[]) : [];
        all.push(...rows);
        if (rows.length < 100 || (meta?.total !== undefined && all.length >= meta.total)) break;
      }
      setCategoryOptions(all);
    } catch {
      // The products screen surfaces its own error; options just stay empty.
    }
  }, [api]);

  const loadList = useCallback(
    async (entity: Entity, filters: Record<string, string | number>) => {
      setLists((prev) => ({ ...prev, [entity]: { ...prev[entity], loading: true, error: null } }));
      const params = new URLSearchParams({ page: String(filters.page ?? 1), per_page: String(PER_PAGE) });
      for (const key of ["q", "category_id", "origin", "is_published", "is_featured"]) {
        const v = filters[key];
        if (v !== undefined && v !== "") params.set(key, String(v));
      }
      try {
        const { data, meta } = await api(`/api/admin/${entity}?${params.toString()}`);
        const rows = Array.isArray(data) ? (data as Row[]) : [];
        setLists((prev) => ({
          ...prev,
          [entity]: { rows, meta: meta ?? { page: Number(filters.page ?? 1), per_page: PER_PAGE, total: rows.length }, loading: false, error: null },
        }));
      } catch (err) {
        setLists((prev) => ({
          ...prev,
          [entity]: { ...prev[entity], loading: false, error: err instanceof Error ? err.message : "تعذّر تحميل القائمة." },
        }));
      }
    },
    [api],
  );

  const refreshCurrentList = useCallback(async () => {
    if (tab === "products") await loadList("products", productFilters);
    else if (tab === "projects") await loadList("projects", projectFilters);
    else if (tab === "categories") await loadList("categories", categoryFilters);
  }, [tab, loadList, productFilters, projectFilters, categoryFilters]);

  /* ------------------------------------------------------------ auth flow */

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiData<{ user: AdminUser }>("/api/admin/me", {}, { skipExpire: true });
        if (cancelled) return;
        setUser(data.user);
        try {
          await ensureCsrf();
        } catch {
          if (!cancelled) notify("info", "أنت مسجّل الدخول، لكن تعذّر تفعيل التعديل تلقائياً. سجّل الدخول مجدداً إن فشل أي حفظ.");
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    })();
    return () => { cancelled = true; };
    // Bootstrap once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadCategoryOptions();
  }, [user, loadCategoryOptions]);

  useEffect(() => {
    if (!user) return;
    if (tab === "overview") void loadOverview();
  }, [user, tab, loadOverview]);

  useEffect(() => {
    if (!user || tab === "overview") return;
    const filters = tab === "products" ? productFilters : tab === "projects" ? projectFilters : categoryFilters;
    const timer = window.setTimeout(() => void loadList(tab, filters), 280);
    return () => window.clearTimeout(timer);
  }, [user, tab, productFilters, projectFilters, categoryFilters, loadList]);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setLoginBusy(true);
    setLoginMessage(null);
    try {
      const data = await apiData<{ user: AdminUser; csrf_token: string }>(
        "/api/admin/login",
        { method: "POST", body: JSON.stringify({ email: email.trim(), password }) },
        { skipExpire: true },
      );
      csrfRef.current = data.csrf_token;
      setUser(data.user);
      setPassword("");
      setTab("overview");
      notify("success", "تم تسجيل الدخول بنجاح.");
    } catch (err) {
      setLoginMessage(err instanceof Error ? err.message : "فشل تسجيل الدخول. تحقق من البريد وكلمة المرور.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function onLogout() {
    if (!confirmDiscard()) return;
    try {
      await api("/api/admin/logout", { method: "POST", body: "{}" }, { skipExpire: true });
    } catch {
      // Clear locally regardless; the cookie may already be gone.
    } finally {
      csrfRef.current = null;
      setUser(null);
      setForm(null);
      setGalleryDirty(false);
      setTab("overview");
      setLoginMessage("تم تسجيل الخروج.");
    }
  }

  function switchTab(next: Tab) {
    if (next === tab && !form) return;
    if (form && !confirmDiscard()) return;
    setForm(null);
    setFormImages([]);
    setOriginalRow(null);
    setGalleryDirty(false);
    setTab(next);
  }

  /* ------------------------------------------------------------- CRUD flow */

  function openCreate(entity: Entity, force = false) {
    if (!force && form && !confirmDiscard()) return;
    const values = blankValues(entity);
    setForm({ entity, id: null, values, original: JSON.stringify(values) });
    setFormImages([]);
    setOriginalRow(null);
    setGalleryDirty(false);
  }

  async function openEdit(entity: Entity, id: number) {
    if (form && !confirmDiscard()) return;
    setFormLoading(true);
    try {
      const detail = await apiData<Row>(`/api/admin/${entity}/${id}`);
      const values = valuesFromRow(entity, detail);
      setForm({ entity, id, values, original: JSON.stringify(values) });
      setFormImages(entity === "categories" ? [] : extractImages(detail));
      setOriginalRow(detail);
      setGalleryDirty(false);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "تعذّر فتح هذا العنصر.");
    } finally {
      setFormLoading(false);
    }
  }

  function closeForm() {
    if (!confirmDiscard()) return;
    setForm(null);
    setFormImages([]);
    setOriginalRow(null);
    setGalleryDirty(false);
    void refreshCurrentList();
  }

  async function onSaveForm(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const problem = validateForm(form.entity, form.values);
    if (problem) {
      notify("error", problem);
      return;
    }
    // Protect the featured trio: only an explicit, confirmed edit may move
    // a project out of featured_order 1–3, unfeature it, or unpublish it.
    if (form.entity === "projects" && originalRow) {
      const originalOrder = num(originalRow.featured_order);
      if (originalOrder !== null && originalOrder >= 1 && originalOrder <= 3) {
        const newOrder = form.values.featured_order === "" ? null : Number(form.values.featured_order);
        if (newOrder !== originalOrder || !form.values.is_featured || !form.values.is_published) {
          const ok = window.confirm(
            `هذا المشروع ضمن الثلاثة المميزة في الصفحة الرئيسية (الترتيب ${fmtNum(originalOrder)}). ` +
              "تغيير ترتيبه أو إلغاء تمييزه أو إلغاء نشره سيغيّر الصفحة الرئيسية. هل تريد المتابعة؟",
          );
          if (!ok) return;
        }
      }
    }
    setSaving(true);
    try {
      const payload = buildPayload(form.entity, form.values);
      if (form.id === null) {
        const created = await apiData<Row>(`/api/admin/${form.entity}`, { method: "POST", body: JSON.stringify(payload) });
        const newId = isObj(created) ? num(created.id) : null;
        notify("success", `أُنشئ ${ENTITY_LABEL[form.entity].one} جديد بنجاح.`);
        if (form.entity === "categories") void loadCategoryOptions();
        void refreshCurrentList();
        if (newId && form.entity !== "categories") {
          // Stay in the editor so gallery images can be added immediately.
          const detail = await apiData<Row>(`/api/admin/${form.entity}/${newId}`).catch(() => ({ ...payload, id: newId }));
          const values = valuesFromRow(form.entity, detail);
          setForm({ entity: form.entity, id: newId, values, original: JSON.stringify(values) });
          setFormImages(extractImages(detail));
          setOriginalRow(detail);
          setGalleryDirty(false);
          notify("info", "يمكنك الآن إضافة صور المعرض بالأسفل.");
        } else {
          setForm(null);
          setOriginalRow(null);
        }
      } else {
        await api(`/api/admin/${form.entity}/${form.id}`, { method: "PUT", body: JSON.stringify(payload) });
        setForm({ ...form, original: JSON.stringify(form.values) });
        setOriginalRow({ ...(originalRow ?? {}), ...payload, id: form.id });
        notify("success", "حُفظت التغييرات بنجاح.");
        if (form.entity === "categories") void loadCategoryOptions();
        void refreshCurrentList();
      }
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "فشل الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  async function quickPatch(entity: Entity, row: Row, payload: Row, success: string) {
    const id = rowId(row);
    if (entity === "projects") {
      const order = num(row.featured_order);
      const touchesTrio =
        order !== null && order >= 1 && order <= 3 &&
        (payload.is_published === false || payload.is_featured === false);
      if (touchesTrio && !window.confirm(
        `«${rowName(row)}» ضمن الثلاثة المميزة في الصفحة الرئيسية (الترتيب ${fmtNum(order)}). هل تريد المتابعة؟`,
      )) return;
    }
    setRowBusy(`${entity}-${id}`);
    try {
      await api(`/api/admin/${entity}/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
      notify("success", success);
      await refreshCurrentList();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "فشل تنفيذ الإجراء.");
    } finally {
      setRowBusy(null);
    }
  }

  async function deleteRow(entity: Entity, row: Row) {
    const id = rowId(row);
    if (entity === "categories") {
      const count = num(row.product_count) ?? 0;
      if (count > 0) {
        notify("error", `لا يمكن حذف تصنيف «${rowName(row)}» لأنه يحتوي على ${fmtNum(count)} منتج. انقل المنتجات إلى تصنيف آخر أو احذفها أولاً.`);
        return;
      }
    }
    if (entity === "projects") {
      const order = num(row.featured_order);
      if (order !== null && order >= 1 && order <= 3 &&
        !window.confirm(`«${rowName(row)}» ضمن الثلاثة المميزة في الصفحة الرئيسية (الترتيب ${fmtNum(order)}). حذفه سيغيّر الصفحة الرئيسية. هل أنت متأكد؟`)) return;
    }
    if (!window.confirm(`حذف ${ENTITY_LABEL[entity].one} «${rowName(row)}» نهائياً؟ لا يمكن التراجع عن هذا الإجراء. لإخفائه فقط، استخدم «إلغاء النشر».`)) return;
    setRowBusy(`${entity}-${id}`);
    try {
      await api(`/api/admin/${entity}/${id}`, { method: "DELETE" });
      notify("success", `حُذف ${ENTITY_LABEL[entity].one} «${rowName(row)}».`);
      if (form && form.entity === entity && form.id === id) {
        setForm(null);
        setOriginalRow(null);
        setGalleryDirty(false);
      }
      if (entity === "categories") void loadCategoryOptions();
      await refreshCurrentList();
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "فشل الحذف.");
    } finally {
      setRowBusy(null);
    }
  }

  /* --------------------------------------------------------- gallery wiring */

  const galleryEntity = form?.entity === "products" ? form.entity : null;

  async function reloadFormImages() {
    if (!form || form.id === null || form.entity === "categories") return;
    const detail = await apiData<Row>(`/api/admin/${form.entity}/${form.id}`);
    setFormImages(extractImages(detail));
    setOriginalRow(detail);
    void refreshCurrentList();
  }

  const galleryProps: GalleryProps | null =
    galleryEntity && form?.id
      ? {
          entity: galleryEntity,
          ownerId: form.id,
          images: formImages,
          addImage: async (payload) => {
            await api(`/api/admin/${galleryEntity}/${form.id}/images`, { method: "POST", body: JSON.stringify(payload) });
          },
          patchImage: async (imageId, payload) => {
            await api(`/api/admin/product-images/${imageId}`, { method: "PATCH", body: JSON.stringify(payload) });
          },
          deleteImage: async (imageId) => {
            await api(`/api/admin/product-images/${imageId}`, { method: "DELETE" });
          },
          uploadFile,
          onChanged: reloadFormImages,
          notify,
          onDirtyChange: setGalleryDirty,
        }
      : null;

  async function uploadIntoField(key: string, file: File | null) {
    if (!file || !form) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      notify("error", `الصورة «${file.name}» أكبر من الحد الأقصى 16MB.`);
      return;
    }
    setSaving(true);
    try {
      const url = await uploadFile(file, () => undefined);
      setForm((prev) => (prev ? { ...prev, values: { ...prev.values, [key]: url } } : prev));
      notify("success", "رُفعت الصورة ووُضع رابطها في الحقل. لا تنسَ الحفظ.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "فشل رفع الصورة.");
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------------------------------------ field UI */

  function renderField(field: FieldDef) {
    if (!form) return null;
    const value = form.values[field.key];
    const setValue = (v: string | boolean) =>
      setForm((prev) => (prev ? { ...prev, values: { ...prev.values, [field.key]: v } } : prev));
    const wide = field.kind === "textarea" || field.key === "image_url" || field.key === "seed_note";
    const inputStyle = field.ltr ? { ...S.input, ...S.ltr } : S.input;

    if (field.kind === "checkbox") {
      return (
        <label key={field.key} style={{ display: "flex", gap: 10, alignItems: "center", background: "#FBFAF6", border: `1px solid ${LINE}`, borderRadius: 12, padding: "12px 14px", fontSize: 14.5, fontWeight: 700, color: NAVY, cursor: "pointer" }}>
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => setValue(e.target.checked)} style={{ width: 18, height: 18, accentColor: NAVY_2 }} />
          {field.label}
        </label>
      );
    }
    return (
      <div key={field.key} className={wide ? "raeda-form-wide" : undefined} style={{ display: "grid", gap: 6 }}>
        <label style={S.label}>
          {field.label}{field.required ? " *" : ""}
          {field.kind === "textarea" ? (
            <textarea style={{ ...inputStyle, minHeight: 96, resize: "vertical" }} dir={field.ltr ? "ltr" : "rtl"} value={str(value)} onChange={(e) => setValue(e.target.value)} />
          ) : field.kind === "select" ? (
            <select style={S.input} value={str(value)} onChange={(e) => setValue(e.target.value)} required={field.required}>
              {field.options ? (
                field.options.map(([v, text]) => (
                  <option key={v} value={v}>{text}</option>
                ))
              ) : (
                <>
                  <option value="">— اختر التصنيف —</option>
                  {categoryOptions.map((c) => (
                    <option key={rowId(c)} value={rowId(c)}>
                      {rowName(c)}{str(c.name_en) && str(c.name_ar) ? ` (${str(c.name_en)})` : ""}{bool(c.is_published) ? "" : " — غير منشور"}
                    </option>
                  ))}
                </>
              )}
            </select>
          ) : (
            <input
              style={inputStyle}
              dir={field.ltr ? "ltr" : undefined}
              type={field.kind === "number" ? "number" : field.kind === "url" ? "url" : "text"}
              inputMode={field.kind === "number" ? "numeric" : undefined}
              min={field.min}
              max={field.max}
              placeholder={field.placeholder}
              required={field.required}
              value={str(value)}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
          {field.hint && <span style={S.hint}>{field.hint}</span>}
        </label>
        {field.kind === "url" && (
          <label style={{ ...S.hint, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            أو ارفع صورة (حتى 16MB):
            <input type="file" accept="image/*" disabled={saving} onChange={(e) => void uploadIntoField(field.key, e.target.files?.[0] ?? null)} />
          </label>
        )}
        {field.kind === "url" && str(value) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={str(value)} alt="" style={{ width: 150, height: 100, objectFit: "cover", borderRadius: 12, border: `1px solid ${LINE}` }} loading="lazy" />
        )}
      </div>
    );
  }

  function renderForm() {
    if (!form) return null;
    const title = form.id === null ? `إضافة ${ENTITY_LABEL[form.entity].one} جديد` : `تعديل ${ENTITY_LABEL[form.entity].one}${originalRow ? `: ${rowName(originalRow)}` : ""}`;
    return (
      <div>
        <div style={S.topbar}>
          <div>
            <h2 style={{ ...S.h1, fontSize: 24 }}>{title}</h2>
            <p style={S.sub}>{dirty ? "لديك تغييرات غير محفوظة." : "كل التغييرات محفوظة."} الحقول المعلّمة بـ * مطلوبة، وباقي الحقول يمكن تركها فارغة.</p>
          </div>
          <button type="button" style={S.btnGhost} onClick={closeForm}>العودة إلى القائمة</button>
        </div>
        <form onSubmit={onSaveForm} style={S.card}>
          <div className="raeda-form-grid">{FIELDS[form.entity].map(renderField)}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
            <button type="submit" style={S.btnGold} disabled={saving}>{saving ? "جارٍ الحفظ…" : form.id === null ? "إنشاء" : "حفظ التغييرات"}</button>
            <button type="button" style={S.btnGhost} onClick={closeForm} disabled={saving}>إلغاء</button>
          </div>
        </form>
        {form.entity !== "categories" && form.id === null && (
          <p style={{ ...S.card, marginTop: 20, color: MUTED }}>معرض الصور يظهر هنا بعد إنشاء {ENTITY_LABEL[form.entity].one} لأول مرة.</p>
        )}
        {galleryProps && <GalleryManager {...galleryProps} />}
        {form.entity === "projects" && form.id !== null && (
          <ProjectGallery
            key={form.id}
            projectId={form.id}
            images={formImages}
            managed={typeof originalRow?.gallery_managed === "boolean" ? originalRow.gallery_managed : undefined}
            send={(method, path, body) => apiData(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })}
            uploadFile={uploadFile}
            reload={reloadFormImages}
            notify={notify}
            onDirtyChange={setGalleryDirty}
          />
        )}
      </div>
    );
  }

  /* --------------------------------------------------------------- overview */

  function countOf(keys: string[]): number | null {
    if (!overview) return null;
    const counts = isObj(overview.counts) ? overview.counts : overview;
    for (const key of keys) {
      const v = num(counts[key]) ?? num(overview[key]);
      if (v !== null) return v;
      const nested = counts[key.split("_")[0]];
      if (isObj(nested)) {
        const inner = num(nested[key.replace(/^[a-z]+_/, "")]) ?? num(nested.total);
        if (inner !== null) return inner;
      }
    }
    return null;
  }

  function renderOverview() {
    const allCards: { label: string; value: number | null; tab: Tab }[] = [
      { label: "المنتجات", value: countOf(["products_total", "products", "total_products"]), tab: "products" },
      { label: "منتجات منشورة", value: countOf(["products_published", "published_products"]), tab: "products" },
      { label: "منتجات غير منشورة", value: countOf(["products_unpublished", "unpublished_products"]), tab: "products" },
      { label: "المشاريع", value: countOf(["projects_total", "projects", "total_projects"]), tab: "projects" },
      { label: "مشاريع منشورة", value: countOf(["projects_published", "published_projects"]), tab: "projects" },
      { label: "مشاريع مميزة", value: countOf(["projects_featured", "featured_projects"]), tab: "projects" },
      { label: "التصنيفات", value: countOf(["categories_total", "categories", "total_categories"]), tab: "categories" },
      { label: "صور المنتجات والمشاريع", value: countOf(["images_total", "images", "total_images"]), tab: "products" },
    ];
    const cards = allCards.filter((c) => c.value !== null || !overviewLoading);
    const healthText =
      health ?? (overview ? str(overview.health) || str(overview.status) || str(overview.api_status) : "");
    const healthy = /^(ok|healthy|up|200)$/i.test(healthText.trim());

    return (
      <div>
        <div style={S.topbar}>
          <div>
            <h2 style={{ ...S.h1, fontSize: 24 }}>نظرة عامة</h2>
            <p style={S.sub}>محتوى موقع الاتحاد الرائدة في لمحة واحدة.</p>
          </div>
          <button type="button" style={S.btnGhost} onClick={() => void loadOverview()} disabled={overviewLoading}>
            {overviewLoading ? "جارٍ التحديث…" : "تحديث"}
          </button>
        </div>

        {overviewError && (
          <div style={{ ...S.errorBox, marginBottom: 18 }} role="alert">
            <span>{overviewError}</span>
            <button type="button" style={S.btnGhost} onClick={() => void loadOverview()}>إعادة المحاولة</button>
          </div>
        )}

        {overviewLoading && !overview ? (
          <div style={{ ...S.card, ...S.empty }} role="status">جارٍ تحميل نظرة عامة…</div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
              {cards.map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => switchTab(card.tab)}
                  style={{ ...S.statCard, textAlign: "right", cursor: "pointer", fontFamily: "inherit" }}
                >
                  <div style={S.statNum}>{card.value === null ? "—" : fmtNum(card.value)}</div>
                  <div style={{ marginTop: 6, fontSize: 14.5, color: "rgba(255,255,255,.88)" }}>{card.label}</div>
                </button>
              ))}
            </div>

            <div style={{ ...S.grid2, marginTop: 18 }}>
              <section style={S.card} aria-label="حالة الخادم">
                <h3 style={{ marginTop: 0, color: NAVY }}>حالة واجهة البرمجة (API)</h3>
                <p style={{ margin: "8px 0" }}>
                  {healthText ? (
                    <Badge tone={healthy ? "green" : "gold"}>{healthy ? "تعمل بشكل طبيعي" : healthText}</Badge>
                  ) : (
                    <Badge tone="gray">جارٍ التحقق…</Badge>
                  )}
                </p>
                <p style={{ ...S.hint, ...S.ltr, margin: 0 }}>{API_BASE}</p>
              </section>
              <section style={S.card} aria-label="معاينة الموقع">
                <h3 style={{ marginTop: 0, color: NAVY }}>معاينة الموقع</h3>
                <p style={{ ...S.sub, marginTop: 0 }}>روابط نسبية على نفس نطاق المعاينة الحالي.</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <a href="/products" target="_blank" rel="noreferrer" style={{ ...S.btn, textDecoration: "none" }}>صفحة المنتجات</a>
                  <a href="/projects" target="_blank" rel="noreferrer" style={{ ...S.btnGhost, textDecoration: "none" }}>صفحة المشاريع</a>
                  <a href="/" target="_blank" rel="noreferrer" style={{ ...S.btnGhost, textDecoration: "none" }}>الصفحة الرئيسية</a>
                </div>
              </section>
            </div>

            <section style={{ ...S.card, marginTop: 18 }} aria-label="إجراءات سريعة">
              <h3 style={{ marginTop: 0, color: NAVY }}>إجراءات سريعة</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button type="button" style={S.btnGold} onClick={() => { if (confirmDiscard()) { setTab("products"); openCreate("products", true); } }}>+ منتج جديد</button>
                <button type="button" style={S.btn} onClick={() => { if (confirmDiscard()) { setTab("projects"); openCreate("projects", true); } }}>+ مشروع جديد</button>
                <button type="button" style={S.btnGhost} onClick={() => { if (confirmDiscard()) { setTab("categories"); openCreate("categories", true); } }}>+ تصنيف جديد</button>
              </div>
              <p style={{ ...S.hint, marginBottom: 0 }}>
                تذكير: المشاريع الثلاثة المميزة في الصفحة الرئيسية لا تتغير إلا بتعديل صريح منك داخل المشروع نفسه.
              </p>
            </section>
          </>
        )}
      </div>
    );
  }

  /* ------------------------------------------------------------------ lists */

  function rowActions(entity: Entity, row: Row) {
    const id = rowId(row);
    const busy = rowBusy === `${entity}-${id}`;
    const published = bool(row.is_published);
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
        <button type="button" style={{ ...S.btn, ...S.btnSmall }} disabled={busy || formLoading} onClick={() => void openEdit(entity, id)}>تعديل</button>
        <button
          type="button" style={{ ...S.btnGhost, ...S.btnSmall }} disabled={busy}
          onClick={() => void quickPatch(entity, row, { is_published: !published },
            published ? `أُلغي نشر «${rowName(row)}» — لم يعد ظاهراً على الموقع.` : `نُشر «${rowName(row)}» على الموقع.`)}
        >{published ? "إلغاء النشر" : "نشر"}</button>
        <button type="button" style={{ ...S.btnDanger, ...S.btnSmall }} disabled={busy} onClick={() => void deleteRow(entity, row)}>حذف</button>
      </div>
    );
  }

  function coverCell(url: unknown, name: string) {
    const src = str(url);
    return src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={name} style={S.thumb} loading="lazy" />
    ) : (
      <span style={S.thumbEmpty}>بلا صورة</span>
    );
  }

  function listShell(entity: Entity, toolbar: ReactNode, table: ReactNode, page: number, onPage: (p: number) => void) {
    const state = lists[entity];
    return (
      <div>
        <div style={S.topbar}>
          <div>
            <h2 style={{ ...S.h1, fontSize: 24 }}>{ENTITY_LABEL[entity].many}</h2>
            <p style={S.sub}>
              {entity === "projects"
                ? "كل المشاريع، المنشورة وغير المنشورة."
                : entity === "products"
                  ? "ابحث وصفِّ حسب التصنيف وحالة النشر."
                  : "تصنيفات المنتجات وعدد منتجات كل تصنيف."}
            </p>
          </div>
          <button type="button" style={S.btnGold} onClick={() => openCreate(entity)}>+ إضافة {ENTITY_LABEL[entity].one}</button>
        </div>
        <div style={S.toolbar}>{toolbar}</div>
        {state.error ? (
          <div style={S.errorBox} role="alert">
            <span>{state.error}</span>
            <button type="button" style={S.btnGhost} onClick={() => void refreshCurrentList()}>إعادة المحاولة</button>
          </div>
        ) : state.loading && state.rows.length === 0 ? (
          <div style={{ ...S.card, ...S.empty }} role="status">جارٍ التحميل…</div>
        ) : state.rows.length === 0 ? (
          <div style={{ ...S.card, ...S.empty }}>
            <p style={{ marginTop: 0 }}>لا نتائج مطابقة. جرّب تغيير البحث أو عوامل التصفية، أو أضف {ENTITY_LABEL[entity].one}اً جديداً.</p>
            <button type="button" style={S.btnGold} onClick={() => openCreate(entity)}>+ إضافة {ENTITY_LABEL[entity].one}</button>
          </div>
        ) : (
          <>
            <div style={{ ...S.tableWrap, opacity: state.loading ? 0.6 : 1 }}>{table}</div>
            <Pagination meta={state.meta} page={page} onPage={onPage} disabled={state.loading} />
          </>
        )}
      </div>
    );
  }

  const searchInput = (value: string, onChange: (v: string) => void, placeholder: string) => (
    <label style={{ ...S.label, flex: "1 1 240px" }}>
      بحث
      <input style={S.input} type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
  const filterSelect = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <label style={{ ...S.label, flex: "0 1 190px" }}>
      {label}
      <select style={S.input} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
  const publishedOptions: [string, string][] = [["", "الكل"], ["1", "منشور فقط"], ["0", "غير منشور فقط"]];
  const featuredOptions: [string, string][] = [["", "الكل"], ["1", "مميز فقط"], ["0", "غير مميز فقط"]];

  function renderProducts() {
    const f = productFilters;
    const set = (patch: Partial<typeof f>) => setProductFilters((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
    return listShell(
      "products",
      <>
        {searchInput(f.q, (q) => set({ q }), "ابحث بالاسم أو الكود…")}
        {filterSelect("التصنيف", f.category_id, (category_id) => set({ category_id }),
          [["", "كل التصنيفات"], ...categoryOptions.map((c): [string, string] => [String(rowId(c)), rowName(c)])])}
        {filterSelect("المنشأ", f.origin, (origin) => set({ origin }), [["", "كل المناشئ"], ["italian", "إيطالي"], ["dutch", "هولندي"], ["turkish", "تركي"], ["chinese", "صيني"]])}
        {filterSelect("حالة النشر", f.is_published, (is_published) => set({ is_published }), publishedOptions)}
        {filterSelect("التميز", f.is_featured, (is_featured) => set({ is_featured }), featuredOptions)}
      </>,
      <table style={S.table}>
        <thead>
          <tr>
            <th style={S.th}>الصورة</th><th style={S.th}>الاسم</th><th style={S.th}>التصنيف</th>
            <th style={S.th}>الكود</th><th style={S.th}>المنشأ</th><th style={S.th}>النشر</th><th style={S.th}>مميز</th>
            <th style={S.th}>الصور</th><th style={S.th}>الترتيب</th><th style={S.th}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {lists.products.rows.map((row) => (
            <tr key={rowId(row)}>
              <td style={S.td}>{coverCell(row.cover_image_url, rowName(row))}</td>
              <td style={S.td}>
                <strong style={{ color: NAVY }}>{rowName(row)}</strong>
                {str(row.name_en) && str(row.name_ar) && <div style={{ ...S.hint, ...S.ltr }}>{str(row.name_en)}</div>}
                <div style={{ ...S.hint, ...S.ltr }}>{str(row.slug)}</div>
              </td>
              <td style={S.td}>{str(row.category_name_ar) || str(row.category_name_en) || (isObj(row.category) ? str(row.category.name_ar) || str(row.category.name_en) : "") || "—"}</td>
              <td style={{ ...S.td, ...S.ltr }}>{str(row.code) || "—"}</td>
              <td style={S.td}>
                {str(row.origin) ? (
                  <Badge tone="gold">{str(row.origin_ar) || ORIGIN_LABEL_AR[str(row.origin)] || str(row.origin)}</Badge>
                ) : (
                  <Badge tone="gray">غير معروف</Badge>
                )}
              </td>
              <td style={S.td}><PublishedBadge value={row.is_published} /></td>
              <td style={S.td}>{bool(row.is_featured) ? <Badge tone="gold">مميز</Badge> : <span style={{ color: MUTED }}>—</span>}</td>
              <td style={S.td}>{fmtNum(row.image_count)}</td>
              <td style={S.td}>{fmtNum(row.sort_order)}</td>
              <td style={S.td}>{rowActions("products", row)}</td>
            </tr>
          ))}
        </tbody>
      </table>,
      f.page,
      (page) => set({ page }),
    );
  }

  function renderProjects() {
    const f = projectFilters;
    const set = (patch: Partial<typeof f>) => setProjectFilters((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
    return listShell(
      "projects",
      <>
        {searchInput(f.q, (q) => set({ q }), "ابحث باسم المشروع أو العميل أو الموقع…")}
        {filterSelect("حالة النشر", f.is_published, (is_published) => set({ is_published }), publishedOptions)}
        {filterSelect("التميز", f.is_featured, (is_featured) => set({ is_featured }), featuredOptions)}
      </>,
      <table style={S.table}>
        <thead>
          <tr>
            <th style={S.th}>الصورة</th><th style={S.th}>المشروع</th><th style={S.th}>الموقع / العميل</th>
            <th style={S.th}>السنة</th><th style={S.th}>النشر</th><th style={S.th}>التميز</th>
            <th style={S.th}>الصور</th><th style={S.th}>الترتيب</th><th style={S.th}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {lists.projects.rows.map((row) => {
            const order = num(row.featured_order);
            return (
              <tr key={rowId(row)}>
                <td style={S.td}>{coverCell(row.cover_image_url, rowName(row))}</td>
                <td style={S.td}>
                  <strong style={{ color: NAVY }}>{rowName(row)}</strong>
                  {str(row.name_en) && <div style={{ ...S.hint, ...S.ltr }}>{str(row.name_en)}</div>}
                  <div style={{ ...S.hint, ...S.ltr }}>{str(row.slug)}</div>
                </td>
                <td style={S.td}>
                  {str(row.location_ar) || str(row.location_en) || "—"}
                  {(str(row.client_ar) || str(row.client_en)) && <div style={S.hint}>{str(row.client_ar) || str(row.client_en)}</div>}
                </td>
                <td style={S.td}>{fmtNum(row.completed_year)}</td>
                <td style={S.td}><PublishedBadge value={row.is_published} /></td>
                <td style={S.td}>
                  {order !== null && order >= 1 && order <= 3
                    ? <Badge tone="gold">مميز {fmtNum(order)} من 3</Badge>
                    : bool(row.is_featured) ? <Badge tone="navy">مميز</Badge> : <span style={{ color: MUTED }}>—</span>}
                </td>
                <td style={S.td}>{fmtNum(row.image_count)}</td>
                <td style={S.td}>{fmtNum(row.sort_order)}</td>
                <td style={S.td}>{rowActions("projects", row)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>,
      f.page,
      (page) => set({ page }),
    );
  }

  function renderCategories() {
    const f = categoryFilters;
    const set = (patch: Partial<typeof f>) => setCategoryFilters((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
    return listShell(
      "categories",
      <>
        {searchInput(f.q, (q) => set({ q }), "ابحث باسم التصنيف…")}
        {filterSelect("حالة النشر", f.is_published, (is_published) => set({ is_published }), publishedOptions)}
      </>,
      <table style={S.table}>
        <thead>
          <tr>
            <th style={S.th}>الصورة</th><th style={S.th}>التصنيف</th><th style={S.th}>المنتجات</th>
            <th style={S.th}>النشر</th><th style={S.th}>الترتيب</th><th style={S.th}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {lists.categories.rows.map((row) => (
            <tr key={rowId(row)}>
              <td style={S.td}>{coverCell(row.image_url, rowName(row))}</td>
              <td style={S.td}>
                <strong style={{ color: NAVY }}>{rowName(row)}</strong>
                {str(row.name_en) && str(row.name_ar) && <div style={{ ...S.hint, ...S.ltr }}>{str(row.name_en)}</div>}
                <div style={{ ...S.hint, ...S.ltr }}>{str(row.slug)}</div>
              </td>
              <td style={S.td}>{fmtNum(row.product_count)}</td>
              <td style={S.td}><PublishedBadge value={row.is_published} /></td>
              <td style={S.td}>{fmtNum(row.sort_order)}</td>
              <td style={S.td}>{rowActions("categories", row)}</td>
            </tr>
          ))}
        </tbody>
      </table>,
      f.page,
      (page) => set({ page }),
    );
  }

  /* ----------------------------------------------------------------- render */

  const toastEls = (
    <div style={S.toastWrap} aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          style={{
            background: t.kind === "error" ? "#FEF3F2" : t.kind === "success" ? "#EAF6EF" : "#EEF3FA",
            border: `1px solid ${t.kind === "error" ? "#F0C6C2" : t.kind === "success" ? "#BFE3CF" : "#C9D7EA"}`,
            color: t.kind === "error" ? DANGER : t.kind === "success" ? SUCCESS : NAVY_2,
            borderRadius: 14,
            padding: "12px 15px",
            fontSize: 14,
            fontWeight: 600,
            boxShadow: "0 12px 32px rgba(15,32,56,.14)",
            display: "flex",
            gap: 10,
            justifyContent: "space-between",
            alignItems: "start",
          }}
        >
          <span>{t.text}</span>
          <button
            type="button"
            aria-label="إغلاق التنبيه"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", fontSize: 16, lineHeight: 1, padding: 0 }}
          >×</button>
        </div>
      ))}
    </div>
  );

  if (!authChecked) {
    return (
      <main style={{ ...S.page, display: "grid", placeItems: "center", padding: 24 }}>
        <style>{RESPONSIVE_CSS}</style>
        <p role="status" style={{ color: MUTED, fontSize: 16 }}>جارٍ التحقق من الجلسة…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main style={{ ...S.page, display: "grid", placeItems: "center", padding: "32px 16px" }}>
        <style>{RESPONSIVE_CSS}</style>
        <div
          className="raeda-login-grid"
          style={{
            width: "min(880px, 100%)",
            display: "grid",
            gridTemplateColumns: "1.05fr 1fr",
            borderRadius: 24,
            overflow: "hidden",
            boxShadow: "0 28px 70px rgba(15,32,56,.22)",
            border: `1px solid ${LINE}`,
            background: "#fff",
          }}
        >
          <section style={{ background: `linear-gradient(160deg, ${NAVY} 0%, ${NAVY_2} 100%)`, color: "#fff", padding: "42px 36px" }}>
            <div style={{ ...S.brand, fontSize: 30 }}>الاتحاد الرائدة</div>
            <div style={S.goldRule} />
            <p style={{ fontSize: 17, lineHeight: 1.9, color: "rgba(255,255,255,.88)", margin: 0 }}>
              لوحة إدارة المنتجات والمشاريع والتصنيفات وصور المعرض.
            </p>
            <p style={{ fontSize: 13.5, lineHeight: 1.8, color: "rgba(255,255,255,.65)" }}>
              منطقة خاصة بفريق الاتحاد الرائدة فقط.
            </p>
          </section>
          <section style={{ padding: "42px 36px" }}>
            <h1 style={{ ...S.h1, fontSize: 24 }}>تسجيل الدخول</h1>
            <p style={S.sub}>أدخل بريد الإدارة وكلمة المرور للمتابعة.</p>
            {loginMessage && (
              <div style={{ ...S.errorBox, margin: "16px 0" }} role="alert"><span>{loginMessage}</span></div>
            )}
            <form onSubmit={onLogin} style={{ display: "grid", gap: 16, marginTop: 20 }}>
              <label style={S.label}>
                البريد الإلكتروني
                <input
                  style={{ ...S.input, ...S.ltr }}
                  dir="ltr"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@raeda.ly"
                />
              </label>
              <label style={S.label}>
                كلمة المرور
                <input
                  style={{ ...S.input, ...S.ltr }}
                  dir="ltr"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button type="submit" style={{ ...S.btnGold, padding: "13px 16px", fontSize: 15.5 }} disabled={loginBusy}>
                {loginBusy ? "جارٍ تسجيل الدخول…" : "تسجيل الدخول"}
              </button>
            </form>
          </section>
        </div>
        {toastEls}
      </main>
    );
  }

  const navItems: { tab: Tab; label: string }[] = [
    { tab: "overview", label: "نظرة عامة" },
    { tab: "products", label: "المنتجات" },
    { tab: "projects", label: "المشاريع" },
    { tab: "categories", label: "التصنيفات" },
  ];

  return (
    <div style={S.page}>
      <style>{RESPONSIVE_CSS}</style>
      <div className="raeda-shell" style={S.shell}>
        <aside className="raeda-sidebar" style={S.sidebar}>
          <div>
            <div style={S.brand}>الاتحاد الرائدة</div>
            <div style={S.brandSub}>لوحة الإدارة</div>
            <div style={S.goldRule} />
          </div>
          <nav className="raeda-nav" style={{ display: "grid", gap: 6 }} aria-label="أقسام لوحة الإدارة">
            {navItems.map((item) => (
              <button
                key={item.tab}
                type="button"
                aria-current={tab === item.tab ? "page" : undefined}
                style={{ ...S.navBtn, ...(tab === item.tab ? S.navBtnActive : {}) }}
                onClick={() => switchTab(item.tab)}
              >
                <span>{item.label}</span>
                {tab === item.tab && <span aria-hidden="true" style={{ color: GOLD }}>●</span>}
              </button>
            ))}
          </nav>
          <div style={{ marginTop: "auto", paddingTop: 26 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{user.display_name || user.email}</div>
            <div style={{ ...S.ltr, fontSize: 12.5, color: "rgba(255,255,255,.68)", margin: "3px 0 14px" }}>{user.email}</div>
            <button
              type="button"
              onClick={() => void onLogout()}
              style={{ ...S.btnGhost, width: "100%", background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}
            >
              تسجيل الخروج
            </button>
          </div>
        </aside>

        <main style={S.main}>
          {formLoading && (
            <div style={{ ...S.card, ...S.empty, marginBottom: 18 }} role="status">جارٍ فتح العنصر…</div>
          )}
          {form
            ? renderForm()
            : tab === "overview"
              ? renderOverview()
              : tab === "products"
                ? renderProducts()
                : tab === "projects"
                  ? renderProjects()
                  : renderCategories()}
        </main>
      </div>
      {toastEls}
    </div>
  );
}
