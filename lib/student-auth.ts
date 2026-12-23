import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import type { AuthenticatedStudent } from "@/lib/student-types";

export const SESSION_COOKIE_NAME = "sead_session";

export type StudentAuthResult =
  | { status: "authenticated"; student: AuthenticatedStudent }
  | { status: "unauthenticated" }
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

function getAuthSecret(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export async function getAuthenticatedStudent(): Promise<StudentAuthResult> {
  try {
    const secretBytes = getAuthSecret();
    if (!secretBytes) {
      return { status: "unauthenticated" };
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      return { status: "unauthenticated" };
    }

    const { payload } = await jwtVerify(token, secretBytes, {
      algorithms: ["HS256"],
    });

    const userId = payload.sub;
    if (!userId || !ObjectId.isValid(userId)) {
      return { status: "unauthenticated" };
    }

    const client = await clientPromise;
    const db = client.db("sead");

    const user = await db.collection<UserDocument>("users").findOne(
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
        },
      }
    );

    if (!user || user.isActive !== true) {
      return { status: "unauthenticated" };
    }

    const role = typeof user.role === "string" ? user.role : "";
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
  } catch {
    return { status: "unauthenticated" };
  }
}

export async function requireStudentForPage(): Promise<
  | { authorized: true; student: AuthenticatedStudent }
  | { authorized: false; role: string }
> {
  const result = await getAuthenticatedStudent();

  if (result.status === "unauthenticated") {
    redirect("/login");
  }

  if (result.status === "forbidden") {
    return { authorized: false, role: result.role };
  }

  return { authorized: true, student: result.student };
}
