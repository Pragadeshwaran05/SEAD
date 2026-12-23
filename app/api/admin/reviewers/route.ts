import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getExistingCollections,
  logAdminAction,
  safeObjectId,
  str,
  strOrNull,
  toIsoOrNull,
} from "@/lib/admin-dashboard";
import type { AdminReviewerRecord } from "@/lib/admin-types";

export async function GET() {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    if (!existing.has("reviewers")) {
      return NextResponse.json({ success: true, items: [], total: 0 });
    }

    const docs = await db
      .collection("reviewers")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const items: AdminReviewerRecord[] = docs.map((d) => {
      const rawStatus = str(d.status);
      const status: AdminReviewerRecord["status"] =
        rawStatus === "Busy" || rawStatus === "Inactive" ? rawStatus : "Active";
      return {
        id: d._id.toString(),
        userId: strOrNull(d.userId),
        fullName: str(d.fullName) || "Reviewer",
        email: str(d.email),
        institution: strOrNull(d.institution),
        specialization: str(d.specialization) || "General Research",
        assignedCount: typeof d.assignedCount === "number" ? d.assignedCount : 0,
        completedCount: typeof d.completedCount === "number" ? d.completedCount : 0,
        status,
        createdAt: toIsoOrNull(d.createdAt),
      };
    });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Admin reviewers GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load reviewers." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const fullName = str(body?.fullName);
    const email = str(body?.email).toLowerCase();
    const institution = str(body?.institution);
    const specialization = str(body?.specialization) || "General Research";

    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Enter a valid reviewer name and email." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const col = db.collection("reviewers");

    const dup = await col.findOne({ email });
    if (dup) {
      return NextResponse.json(
        { success: false, message: "Reviewer with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date();
    const res = await col.insertOne({
      fullName,
      email,
      institution: institution || null,
      specialization,
      assignedCount: 0,
      completedCount: 0,
      status: "Active",
      createdAt: now,
    });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "reviewer_assigned",
      title: "Reviewer assigned",
      description: `${fullName} added to review panel (${specialization}).`,
      subject: fullName,
      entityType: "reviewer",
      entityId: res.insertedId.toString(),
      href: "/admin/reviewers",
    });

    return NextResponse.json(
      { success: true, message: "Reviewer added.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin reviewers POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to add reviewer." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const oid = safeObjectId(str(body?.id));
    const status = str(body?.status);

    if (!oid || !["Active", "Busy", "Inactive"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid reviewer ID or status." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    await db
      .collection("reviewers")
      .updateOne({ _id: oid }, { $set: { status, updatedAt: new Date() } });

    return NextResponse.json({ success: true, message: "Reviewer updated." });
  } catch (error) {
    console.error("Admin reviewers PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update reviewer." },
      { status: 500 }
    );
  }
}
