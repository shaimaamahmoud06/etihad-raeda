import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

/* /admin lives outside the [locale] segment (its own root layout in
   src/app/admin/layout.tsx). Without this bypass, next-intl rewrites
   /admin to /ar/admin, which lands on the [locale]/[...slug] catch-all
   and 404s. Canonical admin URL is /admin; /ar/admin and /en/admin
   redirect to it. Everything else keeps the locale middleware. */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname === "/admin/") {
    return NextResponse.next();
  }

  if (
    pathname === "/ar/admin" ||
    pathname === "/ar/admin/" ||
    pathname === "/en/admin" ||
    pathname === "/en/admin/"
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  return intlMiddleware(request);
}

export const config = {
  // Everything except api, trpc, _next, _vercel and paths with a file extension.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
