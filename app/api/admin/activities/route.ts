import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { getAdminActivities, getExistingCollections } from "@/lib/admin-dashboard";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20));
    const type = searchParams.get("type") ?? "all";

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const { items, total } = await getAdminActivities(db, existing, {
      page,
      limit,
      type,
    });

    return NextResponse.json({
      success: true,
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("Admin activities API error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load platform activities." },
      { status: 500 }
    );
  }
}
