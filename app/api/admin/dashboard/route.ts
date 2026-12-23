import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getAdminDashboardData } from "@/lib/admin-dashboard";
import type { TrendRange } from "@/lib/admin-types";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const rawRange = searchParams.get("range");
    const range: TrendRange =
      rawRange === "12m" || rawRange === "year" ? rawRange : "6m";

    const rawYear = searchParams.get("year");
    const parsedYear = rawYear ? Number.parseInt(rawYear, 10) : undefined;
    const year =
      parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined;

    const data = await getAdminDashboardData(auth.admin, { range, year });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Admin dashboard API error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load admin dashboard data." },
      { status: 500 }
    );
  }
}
