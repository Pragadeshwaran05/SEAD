import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  applyNoStoreHeaders,
  clearSessionCookieOnResponse,
  getImplementedDashboardPathForRole,
  verifySessionToken,
} from "@/lib/auth-config";

const PROTECTED_PREFIXES = ["/student", "/admin", "/researcher"] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // Never cache auth-dependent API responses publicly. Route handlers enforce full DB auth.
  if (pathname.startsWith("/api/")) {
    return applyNoStoreHeaders(NextResponse.next());
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  // Login route: clear invalid cookies, prevent redirect loops, and redirect already-authenticated users.
  if (pathname === "/login") {
    const forceClear = searchParams.get("session") === "invalid";
    if (forceClear) {
      const response = NextResponse.next();
      clearSessionCookieOnResponse(response);
      return applyNoStoreHeaders(response);
    }

    if (token) {
      const session = await verifySessionToken(token);
      if (!session) {
        const response = NextResponse.next();
        clearSessionCookieOnResponse(response);
        return applyNoStoreHeaders(response);
      }

      const destination = getImplementedDashboardPathForRole(session.role);
      if (destination) {
        return applyNoStoreHeaders(
          NextResponse.redirect(new URL(destination, request.url))
        );
      }
    }

    return applyNoStoreHeaders(NextResponse.next());
  }

  // Protected role portals: optimistic JWT check + strict no-store headers.
  // Authoritative MongoDB user/isActive/role checks still run in server layouts and API routes.
  if (isProtectedPath(pathname)) {
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      const returnTo = `${pathname}${search}`;
      loginUrl.searchParams.set("next", returnTo);
      return applyNoStoreHeaders(NextResponse.redirect(loginUrl));
    }

    const session = await verifySessionToken(token);
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("session", "invalid");
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      const response = NextResponse.redirect(loginUrl);
      clearSessionCookieOnResponse(response);
      return applyNoStoreHeaders(response);
    }

    return applyNoStoreHeaders(NextResponse.next());
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/student/:path*",
    "/admin/:path*",
    "/researcher/:path*",
    "/api/auth/:path*",
    "/api/student/:path*",
    "/api/admin/:path*",
    "/api/researcher/:path*",
  ],
};
