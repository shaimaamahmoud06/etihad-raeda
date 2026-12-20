"use server";

import { steps } from "@/content/pages/start-a-project";
import { clean, validateStep, type Values } from "@/lib/form-rules";

/* The "Start a project" server action. Re-checks every step with the same
   rules as the browser, then forwards the lead (attachment included) to the
   catalogue API on Libyan Spider (POST /api/project-leads), which stores it,
   rate-limits by IP, and emails it to sales@raeda.ly. The reference the
   visitor sees is issued by the API only after the email is accepted, so a
   success screen always means the lead reached the sales inbox (or, if mail
   fails, the stored lead is kept and the visitor is told to email instead).

   Environment (Netlify, server-side only — never NEXT_PUBLIC_*):
   - RAEDA_API_BASE_URL: defaults to https://api.raeda.ly
   - RAEDA_LEAD_SECRET: optional shared secret; when set here it must match
     RAEDA_LEAD_SECRET in the API config, and the API rejects calls without it. */

export type SubmitResult = { ok: true; reference: string } | { ok: false; error: "invalid" | "server" };

/** Only these fields may leave the server; anything else in the form data is dropped. */
const ALLOWED_FIELDS = new Set([
  ...steps.flatMap((s) =>
    s.parts.flatMap((p) => {
      switch (p.kind) {
        case "choice":
        case "city":
          return [p.name];
        case "numbers":
        case "fields":
          return p.fields.map((f) => f.name);
        case "file":
          return [];
      }
    }),
  ),
  "locale",
]);

const MAX_FIELD_LENGTH = 500;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  "pdf", "dwg", "dxf", "xls", "xlsx", "csv", "doc", "docx", "jpg", "jpeg", "png", "zip",
]);

export async function submitProject(formData: FormData): Promise<SubmitResult> {
  const values: Values = {};
  let file: File | null = null;
  let honeypot = "";
  let elapsedMs = 0;
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) {
      if (value.size > 0) file = value;
    } else if (key === "website") {
      honeypot = clean(value);
    } else if (key === "elapsed_ms") {
      elapsedMs = Number.parseInt(clean(value), 10) || 0;
    } else if (ALLOWED_FIELDS.has(key)) {
      values[key] = clean(value).slice(0, MAX_FIELD_LENGTH);
    }
  }

  // Honeypot filled or submitted faster than a person can answer six steps:
  // fail as a generic server error, never reveal the trap.
  if (honeypot || (elapsedMs > 0 && elapsedMs < 3000)) {
    return { ok: false, error: "server" };
  }

  for (const step of steps) {
    const errors = validateStep(step, values, file ? { size: file.size } : null);
    if (Object.keys(errors).length) return { ok: false, error: "invalid" };
  }

  if (file) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (file.size > MAX_ATTACHMENT_BYTES || !ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
      return { ok: false, error: "invalid" };
    }
  }

  // Development only: an email ending in @fail.test returns a server error.
  if (process.env.NODE_ENV !== "production" && values.email?.endsWith("@fail.test")) {
    return { ok: false, error: "server" };
  }

  const base = (process.env.RAEDA_API_BASE_URL || "https://api.raeda.ly").replace(/\/$/, "");
  const outgoing = new FormData();
  for (const [k, v] of Object.entries(values)) outgoing.append(k, v);
  outgoing.append("website", "");
  outgoing.append("elapsed_ms", String(elapsedMs));
  if (file) outgoing.append("attachment", file, file.name);

  try {
    const headers: Record<string, string> = { "x-raeda-form": "start-a-project" };
    if (process.env.RAEDA_LEAD_SECRET) headers["x-raeda-lead-secret"] = process.env.RAEDA_LEAD_SECRET;
    const res = await fetch(`${base}/api/project-leads`, {
      method: "POST",
      headers,
      body: outgoing,
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await res.json().catch(() => null)) as { data?: { reference?: string } } | null;
    const reference = data?.data?.reference;
    if (!res.ok || !reference) {
      console.error("[lead] API rejected submission:", res.status);
      return { ok: false, error: "server" };
    }
    return { ok: true, reference };
  } catch (e) {
    console.error("[lead] API unreachable:", e instanceof Error ? e.message : e);
    return { ok: false, error: "server" };
  }
}
