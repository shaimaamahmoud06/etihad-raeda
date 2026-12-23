"use client";

/* eslint-disable @next/next/no-img-element -- photos come from the API's and the site's own URLs. */
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import "./project-gallery.css";

/* A project's photos in /admin: exactly the list, and the order, the website shows.
   Each action is one request the API saves completely or not at all, and the list is read again
   after every action, also after a failed one, so the screen always shows what is really saved.
   Order: moves are kept here until "save order", then sent as one list. The cover is always
   photo 1 (the website shows it first), so it is changed with "set as cover", not by moving. */

export type GalleryImage = {
  id: number;
  url: string;
  thumb_url?: string | null;
  alt_ar: string | null;
  alt_en: string | null;
  is_cover: boolean;
  sort_order: number;
};

type Props = {
  projectId: number;
  images: GalleryImage[];
  /** true: every photo of the project is in this list. false: old photos not registered yet. undefined: old API. */
  managed: boolean | undefined;
  send: (method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) => Promise<unknown>;
  uploadFile: (file: File, onProgress: (pct: number) => void) => Promise<string>;
  reload: () => Promise<void>;
  notify: (kind: "success" | "error" | "info", text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
};

const MAX_BYTES = 16 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const ERRORS: Record<string, string> = {
  duplicate_image: "هذه الصورة موجودة بالفعل في معرض المشروع.",
  gallery_changed: "تغيّر المعرض منذ فتحه (ربما من محرّر آخر). حُدّثت القائمة، فأعد الترتيب ثم احفظه.",
  not_found: "هذه الصورة لم تعد موجودة. حُدّثت القائمة.",
  cover_first: "صورة الغلاف تبقى الأولى دائماً. لتغييرها استخدم «تعيين كغلاف».",
};
const messageOf = (e: unknown) => {
  const code = (e as { code?: string } | null)?.code;
  return (code && ERRORS[code]) || (e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
};
const fileProblem = (f: File) =>
  f.size > MAX_BYTES
    ? `الصورة «${f.name}» أكبر من الحد الأقصى 16MB.`
    : !TYPES.includes(f.type)
      ? `الملف «${f.name}» غير مدعوم. الأنواع المسموحة: JPG وPNG وWebP وGIF.`
      : null;
const altsOf = (i: GalleryImage) => ({ alt_ar: i.alt_ar ?? "", alt_en: i.alt_en ?? "" });

export function ProjectGallery({ projectId, images, managed, send, uploadFile, reload, notify, onDirtyChange }: Props) {
  /** The order being edited (image ids), or null when it is the saved one. */
  const [draft, setDraft] = useState<number[] | null>(null);
  const [alts, setAlts] = useState<Record<number, { alt_ar: string; alt_en: string }>>({});
  const [seen, setSeen] = useState(images);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ text: string; pct: number } | null>(null);
  const [drag, setDrag] = useState<{ id: number; over: number | null } | null>(null);
  const [asking, setAsking] = useState<GalleryImage | null>(null);
  const [broken, setBroken] = useState<Record<string, true>>({});
  const [said, setSaid] = useState("");
  const [link, setLink] = useState("");
  const lock = useRef(false); // state alone would let a fast double click through
  const dialog = useRef<HTMLDialogElement>(null);
  const focusAfter = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  if (images !== seen) {
    setSeen(images);
    // Someone else changed the list: moves made on the old one no longer apply.
    if (images.map((i) => i.id).join() !== seen.map((i) => i.id).join()) setDraft(null);
  }

  const byId = new Map(images.map((i) => [i.id, i]));
  const order = draft ?? images.map((i) => i.id);
  const orderDirty = draft !== null && draft.some((id, i) => id !== images[i]?.id);
  const altDirty = (i: GalleryImage) => {
    const d = alts[i.id];
    return !!d && (d.alt_ar.trim() !== (i.alt_ar ?? "") || d.alt_en.trim() !== (i.alt_en ?? ""));
  };
  const dirty = orderDirty || images.some(altDirty) || link.trim() !== "";
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  // A moved card loses keyboard focus when the browser re-places it: give it back.
  useEffect(() => {
    if (!focusAfter.current) return;
    const [id, control] = focusAfter.current.split(":");
    focusAfter.current = null;
    const card = list.current?.querySelector(`[data-id="${id}"]`);
    const wanted = card?.querySelector<HTMLButtonElement>(`[data-control="${control}"]`);
    (wanted && !wanted.disabled ? wanted : card?.querySelector<HTMLElement>("select"))?.focus();
  }, [draft]);

  useEffect(() => {
    if (asking) dialog.current?.showModal();
    else dialog.current?.close();
  }, [asking]);

  const canOrder = managed !== undefined;
  const others = busy || orderDirty; // everything except ordering waits until the order is saved

  /** One action at a time; the list is always read again afterwards. */
  async function run(action: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    let done: string | null = null;
    try {
      done = await action();
    } catch (e) {
      setError(messageOf(e));
      notify("error", messageOf(e));
    }
    try {
      await reload();
      if (done) notify("success", done);
    } catch {
      const text = `${done ? `${done} لكن ` : ""}تعذّر تحديث القائمة. حدّث الصفحة لرؤية الحالة المحفوظة.`;
      setError(text);
      notify("error", text);
    }
    setProgress(null);
    setBusy(false);
    lock.current = false;
  }

  function move(id: number, to: number, control: string) {
    const target = Math.max(1, Math.min(to, order.length - 1)); // place 1 belongs to the cover
    if (busy || !canOrder || order.indexOf(id) < 1 || order.indexOf(id) === target) return;
    const next = order.filter((x) => x !== id);
    next.splice(target, 0, id);
    focusAfter.current = `${id}:${control}`;
    setDraft(next);
    setSaid(`نُقلت الصورة إلى الموضع ${target + 1} من ${order.length}. لم يُحفظ الترتيب بعد.`);
  }

  const saveOrder = () =>
    run(async () => {
      await send("PUT", `/api/admin/projects/${projectId}/images/order`, { ids: order });
      return "حُفظ الترتيب، وهو الآن على الموقع.";
    });

  function add(files: File[]) {
    if (files.length === 0) return;
    const problem = files.map(fileProblem).find(Boolean);
    if (problem) {
      setError(problem);
      return;
    }
    void run(async () => {
      let added = 0;
      try {
        for (const file of files) {
          const text = `رفع ${added + 1} من ${files.length}: ${file.name}`;
          setProgress({ text, pct: 0 });
          const url = await uploadFile(file, (pct) => setProgress({ text, pct }));
          await send("POST", `/api/admin/projects/${projectId}/images`, { url });
          added++;
        }
      } catch (e) {
        if (files.length === 1) throw e;
        throw new Error(`أُضيفت ${added} من ${files.length} صور، ثم توقف الرفع: ${messageOf(e)}`);
      }
      return added === 1 ? "أُضيفت الصورة في آخر المعرض." : `أُضيفت ${added} صور في آخر المعرض.`;
    });
  }

  function addLink(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await send("POST", `/api/admin/projects/${projectId}/images`, { url: link.trim() });
      setLink("");
      return "أُضيفت الصورة في آخر المعرض.";
    });
  }

  function replace(img: GalleryImage, file: File | undefined) {
    if (!file) return;
    const problem = fileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    void run(async () => {
      const text = `رفع الصورة البديلة: ${file.name}`;
      setProgress({ text, pct: 0 });
      const url = await uploadFile(file, (pct) => setProgress({ text, pct }));
      await send("POST", `/api/admin/project-images/${img.id}/replace`, { url });
      return "استُبدلت الصورة، وبقي موضعها ونصها البديل كما هما.";
    });
  }

  const makeCover = (img: GalleryImage) =>
    run(async () => {
      await send("PATCH", `/api/admin/project-images/${img.id}`, { is_cover: true });
      return "أصبحت هذه صورة الغلاف.";
    });

  const saveAlt = (img: GalleryImage) =>
    run(async () => {
      const d = alts[img.id] ?? altsOf(img);
      await send("PATCH", `/api/admin/project-images/${img.id}`, { alt_ar: d.alt_ar.trim() || null, alt_en: d.alt_en.trim() || null });
      setAlts((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => Number(id) !== img.id)));
      return "حُفظ النص البديل.";
    });

  function remove() {
    const img = asking;
    setAsking(null);
    if (!img) return;
    void run(async () => {
      await send("DELETE", `/api/admin/project-images/${img.id}`);
      return "حُذفت الصورة من المشروع ومن الموقع.";
    });
  }

  const dropOn = (e: DragEvent, id: number) => {
    e.preventDefault();
    if (drag && drag.id !== id) move(drag.id, order.indexOf(id), "");
    setDrag(null);
  };

  return (
    <section className="pg" aria-label="صور المشروع" aria-busy={busy}>
      <h3>صور المشروع ({images.length})</h3>
      <p>هذه هي صور المشروع على الموقع وبالترتيب نفسه. الصورة رقم 1 هي الغلاف. لتغيير الترتيب اسحب الصورة أو استخدم الأزرار، ثم احفظ الترتيب.</p>

      {managed === false && (
        <div className="pg-notice">صور الموقع القديمة لهذا المشروع لم تُسجَّل في لوحة الإدارة بعد، ولذلك يعرض الموقع صوراً إضافية بعد الصور الظاهرة هنا.</div>
      )}
      {managed === undefined && (
        <div className="pg-notice">خادم البيانات لم يُحدَّث بعد: الترتيب والاستبدال غير متاحين الآن، وقد يعرض الموقع صوراً لا تظهر هنا.</div>
      )}
      {error && <div className="pg-error" role="alert">{error}</div>}

      <div className="pg-add">
        <label className="pg-pick" data-off={others}>
          إضافة صور من الجهاز
          <input
            type="file"
            accept={TYPES.join(",")}
            multiple
            disabled={others}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              add(files);
            }}
          />
        </label>
        <span className="pg-hint">JPG أو PNG أو WebP أو GIF، حتى 16MB للصورة.</span>
        <details>
          <summary>إضافة صورة برابط</summary>
          <form onSubmit={addLink}>
            <input type="url" dir="ltr" aria-label="رابط الصورة" placeholder="https://" pattern="https://.+" value={link} onChange={(e) => setLink(e.target.value)} />
            <button type="submit" disabled={others || link.trim() === ""}>إضافة</button>
          </form>
        </details>
        {progress && (
          <div className="pg-progress" role="status">
            <bdi>{progress.text}</bdi> ({progress.pct}%)
            <progress max={100} value={progress.pct} />
          </div>
        )}
      </div>

      {orderDirty && (
        <div className="pg-savebar">
          <span>الترتيب الجديد لم يُحفظ بعد.</span>
          <div>
            <button type="button" className="pg-primary" disabled={busy} onClick={() => void saveOrder()}>{busy ? "جارٍ الحفظ…" : "حفظ الترتيب"}</button>
            <button type="button" disabled={busy} onClick={() => setDraft(null)}>تراجع</button>
          </div>
        </div>
      )}
      <span className="pg-sr" role="status">{said}</span>

      {images.length === 0 && <p>لا صور في هذا المشروع بعد. أول صورة تضيفها تصبح الغلاف.</p>}
      <ul className="pg-list" ref={list}>
        {order.map((id, i) => {
          const img = byId.get(id);
          if (!img) return null;
          const d = alts[id] ?? altsOf(img);
          const movable = canOrder && i > 0;
          const src = img.thumb_url || img.url;
          const label = `الصورة ${i + 1}`;
          return (
            <li
              key={id}
              className="pg-card"
              data-id={id}
              data-cover={i === 0}
              data-dragging={drag?.id === id}
              data-over={drag?.over === id && drag.id !== id}
              draggable={movable && !busy}
              onDragStart={(e) => {
                // Selecting text in a field must not start a drag.
                if ((e.target as HTMLElement).closest?.("input, select, button, a")) return e.preventDefault();
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(id));
                setDrag({ id, over: null });
              }}
              onDragOver={(e) => {
                if (!drag || i === 0) return;
                e.preventDefault();
                if (drag.over !== id) setDrag({ ...drag, over: id });
              }}
              onDrop={(e) => dropOn(e, id)}
              onDragEnd={() => setDrag(null)}
            >
              <div className="pg-photo">
                <img src={src} alt={img.alt_ar || img.alt_en || label} loading="lazy" draggable={false} onError={() => setBroken((p) => ({ ...p, [src]: true }))} />
                <span className="pg-order">{i + 1}</span>
                {i === 0 && <span className="pg-cover">الغلاف</span>}
                {broken[src] && <span className="pg-broken">ملف الصورة لا يفتح</span>}
              </div>
              <div className="pg-body">
                <a className="pg-file" href={img.url} target="_blank" rel="noreferrer" title={img.url}>{img.url.split("/").pop()}</a>
                {i === 0 ? (
                  <span className="pg-hint">الغلاف يظهر أولاً دائماً. لتغييره اختر «تعيين كغلاف» على صورة أخرى.</span>
                ) : (
                  <div className="pg-move" role="group" aria-label={`ترتيب ${label}`}>
                    <button type="button" data-control="before" disabled={busy || !canOrder || i === 1} aria-label={`تقديم ${label}`} onClick={() => move(id, i - 1, "before")}>تقديم</button>
                    <select aria-label={`موضع ${label}`} disabled={busy || !canOrder} value={i + 1} onChange={(e) => move(id, Number(e.target.value) - 1, "select")}>
                      {order.slice(1).map((_, n) => <option key={n} value={n + 2}>{n + 2}</option>)}
                    </select>
                    <button type="button" data-control="after" disabled={busy || !canOrder || i === order.length - 1} aria-label={`تأخير ${label}`} onClick={() => move(id, i + 1, "after")}>تأخير</button>
                  </div>
                )}
                <label className="pg-field">
                  النص البديل بالعربية
                  <input type="text" maxLength={255} value={d.alt_ar} disabled={busy} onChange={(e) => setAlts((p) => ({ ...p, [id]: { ...d, alt_ar: e.target.value } }))} />
                </label>
                <label className="pg-field">
                  النص البديل بالإنجليزية
                  <input type="text" dir="ltr" maxLength={255} value={d.alt_en} disabled={busy} onChange={(e) => setAlts((p) => ({ ...p, [id]: { ...d, alt_en: e.target.value } }))} />
                </label>
                <div className="pg-actions">
                  {altDirty(img) && <button type="button" className="pg-primary" disabled={others} onClick={() => void saveAlt(img)}>حفظ النص</button>}
                  {i > 0 && <button type="button" disabled={others} aria-label={`تعيين ${label} كغلاف`} onClick={() => void makeCover(img)}>تعيين كغلاف</button>}
                  <label className="pg-pick" data-off={others || !canOrder}>
                    استبدال
                    <input
                      type="file"
                      accept={TYPES.join(",")}
                      aria-label={`استبدال ${label}`}
                      disabled={others || !canOrder}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        replace(img, file);
                      }}
                    />
                  </label>
                  <button type="button" className="pg-danger" disabled={others} aria-label={`حذف ${label}`} onClick={() => setAsking(img)}>حذف</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <dialog ref={dialog} className="pg-dialog" aria-labelledby="pg-ask" onClose={() => setAsking(null)}>
        {asking && (
          <>
            <h4 id="pg-ask">حذف الصورة {order.indexOf(asking.id) + 1} من المشروع؟</h4>
            <img src={asking.thumb_url || asking.url} alt={asking.alt_ar || ""} />
            <p>
              ستختفي من الموقع فوراً، ولا يمكن التراجع من هنا.
              {asking.is_cover && images.length > 1 && " هذه صورة الغلاف، وستصبح الصورة 2 هي الغلاف."}
              {images.length === 1 && " هذه آخر صورة، وسيبقى المشروع بلا صور."}
            </p>
            <div>
              <button type="button" autoFocus onClick={() => setAsking(null)}>إلغاء</button>
              <button type="button" className="pg-danger-solid" onClick={remove}>حذف الصورة</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
