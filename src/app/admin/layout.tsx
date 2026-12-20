import type { Metadata } from "next";
import type { ReactNode } from "react";

/* Admin root layout. The public site's root layout is
   src/app/[locale]/layout.tsx; /admin sits outside the locale segment
   (src/proxy.ts bypasses next-intl for it), so it needs its own
   <html>/<body>. Arabic-first RTL, deliberately plain: no site
   header/footer, noindex, and nothing here holds any secret. */

export const metadata: Metadata = {
  title: "الاتحاد الرائدة — لوحة الإدارة",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f4ef", color: "#14213d" }}>
        {children}
      </body>
    </html>
  );
}
