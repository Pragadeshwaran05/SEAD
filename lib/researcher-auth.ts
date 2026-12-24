import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { SESSION_COOKIE_NAME } from "@/lib/student-auth";
import type { AuthenticatedResearcher } from "@/lib/researcher-types";

export type ResearcherAuthResult =
  | { status: "authenticated"; researcher: AuthenticatedResearcher }
  | { status: "unauthenticated" }
  | { status: "forbidden"; role: string };

interface ResearcherUserDoc {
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

function getAuthSecret(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

function toIsoOrNull(val: unknown): string | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val.toISOString();
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return null;
}

export async function getAuthenticatedResearcher(): Promise<ResearcherAuthResult> {
  try {
    const secretBytes = getAuthSecret();
    if (!secretBytes) return { status: "unauthenticated" };

    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return { status: "unauthenticated" };

    const { payload } = await jwtVerify(token, secretBytes, {
      algorithms: ["HS256"],
    });

    const userId = payload.sub;
    if (!userId || !ObjectId.isValid(userId)) {
      return { status: "unauthenticated" };
    }

    const client = await clientPromise;
    const db = client.db("sead");

    const user = await db.collection<ResearcherUserDoc>("users").findOne(
      { _id: new ObjectId(userId) },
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
      return { status: "unauthenticated" };
    }

    const role = typeof user.role === "string" ? user.role : "";
    if (role !== "researcher") {
      return { status: "forbidden", role: role || "unknown" };
    }

    return {
      status: "authenticated",
      researcher: {
        id: user._id.toString(),
        fullName:
          typeof user.fullName === "string" && user.fullName.trim()
            ? user.fullName.trim()
            : "Researcher",
        email: typeof user.email === "string" ? user.email : "",
        phone: typeof user.phone === "string" ? user.phone : null,
        institution:
          typeof user.institution === "string" ? user.institution : null,
        role: "researcher",
        avatarUrl: typeof user.avatarUrl === "string" ? user.avatarUrl : null,
        createdAt: toIsoOrNull(user.createdAt),
      },
    };
  } catch {
    return { status: "unauthenticated" };
  }
}

export async function requireResearcherForPage(): Promise<
  | { authorized: true; researcher: AuthenticatedResearcher }
  | { authorized: false; role: string }
> {
  const result = await getAuthenticatedResearcher();
  if (result.status === "unauthenticated") redirect("/login");
  if (result.status === "forbidden") {
    return { authorized: false, role: result.role };
  }
  return { authorized: true, researcher: result.researcher };
}

export async function requireResearcherApi(): Promise<
  | { ok: true; researcher: AuthenticatedResearcher }
  | { ok: false; response: NextResponse }
> {
  const result = await getAuthenticatedResearcher();
  if (result.status === "unauthenticated") {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (result.status === "forbidden") {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: "Researcher role access required." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, researcher: result.researcher };
}
