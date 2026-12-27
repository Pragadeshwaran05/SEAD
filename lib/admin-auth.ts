import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import {
  SESSION_COOKIE_NAME,
  applyNoStoreHeaders,
  normalizeRole,
  verifySessionToken,
} from "@/lib/auth-config";
import type { AuthenticatedAdmin } from "@/lib/admin-types";

export type AdminAuthResult =
  | { status: "authenticated"; admin: AuthenticatedAdmin }
  | { status: "unauthenticated"; reason: "missing" | "invalid" }
  | { status: "forbidden"; role: string };

interface AdminUserDoc {
  _id: ObjectId;
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  institution?: unknown;
  role?: unknown;
  isActive?: unknown;
  avatarUrl?: unknown;
  createdAt?: unknown;
}

function toIsoOrNull(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return null;
}

export async function getAuthenticatedAdmin(): Promise<AdminAuthResult> {
  // Always read cookies() outside try/catch so Next.js 16 never swallows its dynamic bailout signal
  // or prerenders an unauthenticated redirect into the static/CDN cache.
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return { status: "unauthenticated", reason: "missing" };
  }

  const verified = await verifySessionToken(token);
  if (!verified || !ObjectId.isValid(verified.userId)) {
    return { status: "unauthenticated", reason: "invalid" };
  }

  try {
    const client = await clientPromise;
    const db = client.db("sead");

    const user = await db.collection<AdminUserDoc>("users").findOne(
      { _id: new ObjectId(verified.userId) },
      {
        projection: {
          fullName: 1,
          email: 1,
          phone: 1,
          institution: 1,
          role: 1,
          isActive: 1,
          avatarUrl: 1,
          createdAt: 1,
        },
      }
    );

    if (!user || user.isActive !== true) {
      return { status: "unauthenticated", reason: "invalid" };
    }

    const role = normalizeRole(user.role);
    if (role !== "admin") {
      return { status: "forbidden", role: role || "unknown" };
    }

    const fullName =
      typeof user.fullName === "string" && user.fullName.trim()
        ? user.fullName.trim()
        : "Administrator";
    const email = typeof user.email === "string" ? user.email : "";

    return {
      status: "authenticated",
      admin: {
        id: user._id.toString(),
        fullName,
        email,
        phone: typeof user.phone === "string" ? user.phone : null,
        institution:
          typeof user.institution === "string" ? user.institution : null,
        role: "admin",
        avatarUrl: typeof user.avatarUrl === "string" ? user.avatarUrl : null,
        createdAt: toIsoOrNull(user.createdAt),
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Admin auth database lookup failed:", error instanceof Error ? error.message : "unknown error");
    throw error;
  }
}

export async function requireAdminForPage(): Promise<
  | { authorized: true; admin: AuthenticatedAdmin }
  | { authorized: false; role: string }
> {
  const result = await getAuthenticatedAdmin();

  if (result.status === "unauthenticated") {
    redirect(
      result.reason === "invalid" ? "/login?session=invalid" : "/login"
    );
  }

  if (result.status === "forbidden") {
    return { authorized: false, role: result.role };
  }

  return { authorized: true, admin: result.admin };
}

export async function requireAdminApi(): Promise<
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; response: NextResponse }
> {
  const result = await getAuthenticatedAdmin();

  if (result.status === "unauthenticated") {
    return {
      ok: false,
      response: applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Authentication required." },
          { status: 401 }
        )
      ),
    };
  }

  if (result.status === "forbidden") {
    return {
      ok: false,
      response: applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Administrator access required." },
          { status: 403 }
        )
      ),
    };
  }

  return { ok: true, admin: result.admin };
}
