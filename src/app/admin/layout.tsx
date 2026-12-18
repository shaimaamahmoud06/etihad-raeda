import type { Metadata } from "next";
import type { ReactNode } from "react";

/* Admin scaffold root layout. The public site's root layout is
   src/app/[locale]/layout.tsx; /admin sits outside the locale segment, so it
   needs its own <html>/<body>. Deliberately plain: no site header/footer,
   noindex, and nothing here creates an admin user or holds any secret. */

export const metadata: Metadata = {
  title: "Etihad Raeda — Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f4ef", color: "#14213d" }}>
        {children}
      </body>
    </html>
  );
}
