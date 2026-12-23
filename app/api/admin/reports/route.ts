import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getAdminReportsData, sanitizeCsvCell } from "@/lib/admin-dashboard";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const data = await getAdminReportsData();
    const { searchParams } = new URL(request.url);

    if (searchParams.get("format") === "csv") {
      const lines: string[] = [
        ["Category", "Metric", "Value"].map(sanitizeCsvCell).join(","),
        ...Object.entries(data.totals).map(([k, v]) =>
          ["Totals", k, v].map(sanitizeCsvCell).join(",")
        ),
        ...data.roleDistribution.map((r) =>
          ["User Role", r.label, r.count].map(sanitizeCsvCell).join(",")
        ),
        ...data.domainDistribution.map((d) =>
          ["Research Domain", d.domain, d.count].map(sanitizeCsvCell).join(",")
        ),
        ...data.submissionStatusDistribution.map((s) =>
          ["Submission Status", s.status, s.count].map(sanitizeCsvCell).join(",")
        ),
      ];

      return new NextResponse(lines.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="sead-admin-report.csv"',
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Admin reports GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to generate report." },
      { status: 500 }
    );
  }
}
