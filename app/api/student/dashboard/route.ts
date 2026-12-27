import { NextResponse } from "next/server";
import { applyNoStoreHeaders } from "@/lib/auth-config";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import { getStudentDashboardData } from "@/lib/student-dashboard";

export async function GET() {
  try {
    const auth = await getAuthenticatedStudent();

    if (auth.status === "unauthenticated") {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Authentication required." },
          { status: 401 }
        )
      );
    }

    if (auth.status === "forbidden") {
      return applyNoStoreHeaders(
        NextResponse.json(
          { success: false, message: "Student role access required." },
          { status: 403 }
        )
      );
    }

    const data = await getStudentDashboardData(auth.student);

    return applyNoStoreHeaders(
      NextResponse.json({
        success: true,
        data,
      })
    );
  } catch (error) {
    console.error("Student dashboard API error:", error);
    return applyNoStoreHeaders(
      NextResponse.json(
        { success: false, message: "Unable to load student dashboard data." },
        { status: 500 }
      )
    );
  }
}
