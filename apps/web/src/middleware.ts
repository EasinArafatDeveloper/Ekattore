import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

const intlMiddleware = createMiddleware({
  locales: ['bn', 'en'],
  defaultLocale: 'bn',
  localePrefix: 'always',
});

// Routes that require authentication
const protectedRoutes = ['/feed', '/profile', '/notifications', '/settings'];
// Routes that redirect to feed if already logged in
const authRoutes = ['/login', '/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('accessToken')?.value;

  // ── Geo-block check ───────────────────────────────────────────────
  // In production, we check at the API level too.
  // Here we handle the /blocked page routing.
  const blockedCookie = request.cookies.get('geo_blocked')?.value;
  if (blockedCookie === 'true' && pathname !== '/blocked') {
    return NextResponse.redirect(new URL('/blocked', request.url));
  }

  // ── Strip locale from pathname for route matching ─────────────────
  const pathnameWithoutLocale = pathname.replace(/^\/(?:bn|en)/, '') || '/';

  // ── Auth redirects ────────────────────────────────────────────────
  const isProtected = protectedRoutes.some((route) =>
    pathnameWithoutLocale.startsWith(route)
  );
  const isAuthRoute = authRoutes.some((route) =>
    pathnameWithoutLocale.startsWith(route)
  );

  // ── Determine locale dynamically for redirect paths ────────────────
  let locale = 'bn';
  if (pathname.startsWith('/en')) {
    locale = 'en';
  } else if (pathname.startsWith('/bn')) {
    locale = 'bn';
  } else {
    const nextLocale = request.cookies.get('NEXT_LOCALE')?.value;
    if (nextLocale === 'en' || nextLocale === 'bn') {
      locale = nextLocale;
    }
  }

  if (isProtected && !token) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && token) {
    return NextResponse.redirect(new URL(`/${locale}/feed`, request.url));
  }

  // ── i18n middleware ───────────────────────────────────────────────
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js|.*\\..*).*)' ,
  ],
};
