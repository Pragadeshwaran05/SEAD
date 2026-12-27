import { jwtVerify } from "jose";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "sead_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const REMEMBER_ME_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const NO_STORE_CACHE_CONTROL =
  "private, no-store, no-cache, must-revalidate";

/**
 * Portal routes that currently exist in `app/`.
 */
export const IMPLEMENTED_ROLE_DASHBOARD_PATHS: Record<string, string> = {
  student: "/student/dashboard",
  researcher: "/researcher/dashboard",
  admin: "/admin/dashboard",
};

/**
 * All known SEAD role dashboard destinations.
 */
export const ROLE_DASHBOARD_PATHS: Record<string, string> = {
  ...IMPLEMENTED_ROLE_DASHBOARD_PATHS,
  mentor: "/mentor/dashboard",
  industry_expert: "/industry-expert/dashboard",
  college: "/college/dashboard",
};

export interface VerifiedSessionPayload {
  userId: string;
  role: string;
  email: string | null;
}

export function normalizeRole(role: unknown): string {
  return typeof role === "string" ? role.trim().toLowerCase() : "";
}

export function getAuthSecretBytes(): Uint8Array | null {
  const raw = process.env.AUTH_SECRET;
  const secret = typeof raw === "string" ? raw.trim() : "";
  if (secret.length < 32) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export function getDashboardPathForRole(role: unknown): string | null {
  const normalized = normalizeRole(role);
  return ROLE_DASHBOARD_PATHS[normalized] ?? null;
}

export function getImplementedDashboardPathForRole(
  role: unknown
): string | null {
  const normalized = normalizeRole(role);
  return IMPLEMENTED_ROLE_DASHBOARD_PATHS[normalized] ?? null;
}

export function isSafeInternalPath(
  candidate: string | null | undefined
): candidate is string {
  if (!candidate || typeof candidate !== "string") return false;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return false;
  if (candidate.includes("\\")) return false;
  return true;
}

export function applyNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", NO_STORE_CACHE_CONTROL);
  response.headers.set("Pragma", "no-cache");

  const existingVary = response.headers.get("Vary");
  if (!existingVary) {
    response.headers.set("Vary", "Cookie");
  } else {
    const parts = existingVary
      .split(",")
      .map((part) => part.trim().toLowerCase());
    if (!parts.includes("cookie")) {
      response.headers.set("Vary", `${existingVary}, Cookie`);
    }
  }

  return response;
}

export function clearSessionCookieOnResponse(
  response: NextResponse
): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}

export async function verifySessionToken(
  token: string
): Promise<VerifiedSessionPayload | null> {
  const secretBytes = getAuthSecretBytes();
  if (!secretBytes || !token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secretBytes, {
      algorithms: ["HS256"],
    });

    const userId = typeof payload.sub === "string" ? payload.sub : "";
    if (!userId) {
      return null;
    }

    return {
      userId,
      role: normalizeRole(payload.role),
      email: typeof payload.email === "string" ? payload.email : null,
    };
  } catch {
    return null;
  }
}
