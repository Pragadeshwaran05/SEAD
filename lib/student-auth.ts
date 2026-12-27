import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import {
  SESSION_COOKIE_NAME,
  normalizeRole,
  verifySessionToken,
} from "@/lib/auth-config";
import type { AuthenticatedStudent } from "@/lib/student-types";

export { SESSION_COOKIE_NAME };

export type StudentAuthResult =
  | { status: "authenticated"; student: AuthenticatedStudent }
  | { status: "unauthenticated"; reason: "missing" | "invalid" }
  | { status: "forbidden"; role: string };

interface UserDocument {
  _id: ObjectId;
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  institution?: unknown;
  role?: unknown;
  isActive?: unknown;
  avatarUrl?: unknown;
}

export async function getAuthenticatedStudent(): Promise<StudentAuthResult> {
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

    const user = await db.collection<UserDocument>("users").findOne(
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
        },
      }
    );

    if (!user || user.isActive !== true) {
      return { status: "unauthenticated", reason: "invalid" };
    }

    const role = normalizeRole(user.role);
    if (role !== "student") {
      return { status: "forbidden", role: role || "unknown" };
    }

    const fullName =
      typeof user.fullName === "string" && user.fullName.trim()
        ? user.fullName.trim()
        : "Student";
    const email = typeof user.email === "string" ? user.email : "";

    return {
      status: "authenticated",
      student: {
        id: user._id.toString(),
        fullName,
        email,
        phone: typeof user.phone === "string" ? user.phone : null,
        institution:
          typeof user.institution === "string" ? user.institution : null,
        role: "student",
        avatarUrl: typeof user.avatarUrl === "string" ? user.avatarUrl : null,
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Student auth database lookup failed:", error instanceof Error ? error.message : "unknown error");
    throw error;
  }
}

export async function requireStudentForPage(): Promise<
  | { authorized: true; student: AuthenticatedStudent }
  | { authorized: false; role: string }
> {
  const result = await getAuthenticatedStudent();

  if (result.status === "unauthenticated") {
    redirect(
      result.reason === "invalid" ? "/login?session=invalid" : "/login"
    );
  }

  if (result.status === "forbidden") {
    return { authorized: false, role: result.role };
  }

  return { authorized: true, student: result.student };
}
