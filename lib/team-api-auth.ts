import { NextResponse } from "next/server";
import { applyNoStoreHeaders } from "@/lib/auth-config";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import type { AuthenticatedStudent } from "@/lib/student-types";

export async function requireStudentApi(): Promise<
  | { ok: true; student: AuthenticatedStudent }
  | { ok: false; response: NextResponse }
> {
  const auth = await getAuthenticatedStudent();
  if (auth.status === "unauthenticated") {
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
  if (auth.status === "forbidden") {
    return {
      ok: false,
      response: applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Student access required." },
          { status: 403 }
        )
      ),
    };
  }
  return { ok: true, student: auth.student };
}

export function handleTeamError(error: unknown, fallbackMessage: string) {
  if (error instanceof Error) {
    if (error.message === "INVALID_TEAM_ID") {
      return NextResponse.json(
        { success: false, message: "Invalid team ID." },
        { status: 400 }
      );
    }
    if (error.message === "TEAM_NOT_FOUND") {
      return NextResponse.json(
        { success: false, message: "Team not found." },
        { status: 404 }
      );
    }
    if (error.message === "FORBIDDEN_TEAM_ACCESS") {
      return NextResponse.json(
        { success: false, message: "You are not a member of this team." },
        { status: 403 }
      );
    }
  }
  console.error(fallbackMessage, error);
  return NextResponse.json(
    { success: false, message: fallbackMessage },
    { status: 500 }
  );
}
