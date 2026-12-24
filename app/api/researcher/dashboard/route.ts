import { NextResponse } from "next/server";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { getResearcherDashboardData } from "@/lib/researcher-dashboard";

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;
    const data = await getResearcherDashboardData(auth.researcher);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Researcher dashboard GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load researcher dashboard." },
      { status: 500 }
    );
  }
}
