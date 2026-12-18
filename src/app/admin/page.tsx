"use client";

import { useEffect, useState, type FormEvent } from "react";

/* Admin login scaffold only — no CRUD screens yet, no admin user is created
   here, and no credentials/secrets are stored in code or browser storage.

   How auth works against https://api.raeda.ly (cross-site from Netlify):
   - POST /api/admin/login {email, password} sets a Secure HttpOnly session
     cookie and returns { data: { user, csrf_token } }.
   - Every call sends credentials: "include" so the cookie travels.
   - Writes (POST/PUT/PATCH/DELETE) must also send X-CSRF-Token. The token
     is kept in memory only (React state), never localStorage/sessionStorage.
   - GET /api/admin/me confirms the session but does NOT return a CSRF token,
     so after a page reload writes need a fresh login until the API returns
     one from /me. The UI says so instead of failing silently.
   - Cross-site cookies require the API config RAEDA_COOKIE_SAMESITE=None
     with RAEDA_COOKIE_SECURE=1, and this exact Netlify origin listed in
     RAEDA_CORS_ORIGINS. Without that, login will appear to succeed and /me
     will 401. See APPLY.md.
   - NEXT_PUBLIC_RAEDA_API_BASE_URL is public by design (it is just the API
     origin); never put a password, token or DB credential in a NEXT_PUBLIC_*
     variable. */

const API_BASE = (process.env.NEXT_PUBLIC_RAEDA_API_BASE_URL ?? "https://api.raeda.ly").replace(/\/+$/, "");

type AdminUser = { id: number; email: string; display_name?: string | null; role?: string };

async function api<T>(path: string, init: RequestInit = {}, csrfToken?: string | null): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "content-type": "application/json",
      ...(csrfToken ? { "x-csrf-token": csrfToken } : {}),
      ...init.headers,
    },
  });
  const body = (await res.json().catch(() => null)) as
    | { data?: T; error?: { message?: string } }
    | null;
  if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  return body?.data as T;
}

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<AdminUser | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("جارٍ التحقق من الجلسة…");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ user: AdminUser }>("/api/admin/me")
      .then(({ user: me }) => {
        setUser(me);
        setStatus("تم تسجيل الدخول. سجّل الدخول مجدداً لتفعيل التعديل.");
      })
      .catch(() => setStatus("غير مسجّل الدخول."));
  }, []);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("جارٍ تسجيل الدخول…");
    try {
      const data = await api<{ user: AdminUser; csrf_token: string }>("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setUser(data.user);
      setCsrfToken(data.csrf_token);
      setPassword("");
      setStatus("تم تسجيل الدخول بنجاح.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "فشل تسجيل الدخول.");
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    setBusy(true);
    try {
      await api("/api/admin/logout", { method: "POST", body: "{}" }, csrfToken);
      setUser(null);
      setCsrfToken(null);
      setStatus("تم تسجيل الخروج.");
    } catch (err) {
      setStatus(
        err instanceof Error
          ? `${err.message} إذا حدث هذا بعد تحديث الصفحة، سجّل الدخول مجدداً أولاً.`
          : "فشل تسجيل الخروج.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: "10vh auto", padding: 24 }}>
      <h1 style={{ fontSize: 24 }}>الاتحاد الرائدة — لوحة الإدارة</h1>
      <p role="status">{status}</p>
      {user ? (
        <>
          <p>
            {user.display_name ?? user.email} ({user.email})
          </p>
          <button type="button" onClick={onLogout} disabled={busy}>
            تسجيل الخروج
          </button>
        </>
      ) : (
        <form onSubmit={onLogin} style={{ display: "grid", gap: 12 }}>
          <label>
            البريد الإلكتروني
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ display: "block", width: "100%", padding: 8, direction: "ltr", textAlign: "left" }}
            />
          </label>
          <label>
            كلمة المرور
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ display: "block", width: "100%", padding: 8, direction: "ltr", textAlign: "left" }}
            />
          </label>
          <button type="submit" disabled={busy}>
            تسجيل الدخول
          </button>
        </form>
      )}
    </main>
  );
}
