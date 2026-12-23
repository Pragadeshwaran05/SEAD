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
import type { AdminProjectRecord } from "@/lib/admin-types";

const ALLOWED_STATUSES = [
  "Ongoing",
  "Completed",
  "Under Review",
  "On Hold",
  "Rejected",
];

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    const statusFilter = (searchParams.get("status") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    if (!existing.has("projects")) {
      return NextResponse.json({ success: true, items: [], total: 0 });
    }

    const docs = await db
      .collection("projects")
      .find({})
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(200)
      .toArray();

    const items: AdminProjectRecord[] = docs
      .map((doc) => ({
        id: doc._id.toString(),
        title: str(doc.title) || "Untitled Research Project",
        domain: str(doc.domain) || str(doc.researchDomain) || "General Research",
        status: str(doc.status) || "Ongoing",
        institution: strOrNull(doc.institution),
        ownerName: strOrNull(doc.ownerName) ?? strOrNull(doc.mentorName),
        completionPercentage:
          typeof doc.completionPercentage === "number"
            ? doc.completionPercentage
            : typeof doc.progress === "number"
            ? doc.progress
            : null,
        createdAt: toIsoOrNull(doc.createdAt),
        updatedAt: toIsoOrNull(doc.updatedAt) ?? toIsoOrNull(doc.createdAt),
      }))
      .filter((p) => {
        if (statusFilter && statusFilter !== "all") {
          if (p.status.toLowerCase() !== statusFilter) return false;
        }
        if (query) {
          return (
            p.title.toLowerCase().includes(query) ||
            p.domain.toLowerCase().includes(query) ||
            (p.institution ?? "").toLowerCase().includes(query)
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Admin projects GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load research projects." },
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

    const title = str(body?.title);
    const domain = str(body?.domain) || "General Research";
    const status = ALLOWED_STATUSES.includes(str(body?.status))
      ? str(body?.status)
      : "Ongoing";
    const institution = str(body?.institution);
    const ownerName = str(body?.ownerName);
    const description = str(body?.description);

    if (!title || title.length < 3) {
      return NextResponse.json(
        { success: false, message: "Enter a valid project title." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();

    const res = await db.collection("projects").insertOne({
      title,
      domain,
      researchDomain: domain,
      status,
      institution: institution || null,
      ownerName: ownerName || auth.admin.fullName,
      description: description || "",
      completionPercentage: status === "Completed" ? 100 : 0,
      createdByAdminId: auth.admin.id,
      createdAt: now,
      updatedAt: now,
    });

    await logAdminAction(db, {
      admin: auth.admin,
      type: status === "Completed" ? "project_approved" : "project_created",
      title: "Research project created",
      description: `${title} (${domain}) added with status ${status}.`,
      subject: title,
      entityType: "project",
      entityId: res.insertedId.toString(),
      href: "/admin/projects",
    });

    return NextResponse.json(
      { success: true, message: "Project created.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin projects POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create project." },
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

    if (!oid || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID or status." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await db.collection("projects").findOne({ _id: oid }, { projection: { title: 1 } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Project not found." },
        { status: 404 }
      );
    }

    await db
      .collection("projects")
      .updateOne({ _id: oid }, { $set: { status, updatedAt: new Date() } });

    await logAdminAction(db, {
      admin: auth.admin,
      type: status === "Completed" || status === "Ongoing" ? "project_approved" : "admin_action",
      title: "Project status updated",
      description: `${str(existing.title)} moved to ${status}.`,
      subject: str(existing.title),
      entityType: "project",
      entityId: oid.toString(),
      href: "/admin/projects",
    });

    return NextResponse.json({ success: true, message: "Project updated." });
  } catch (error) {
    console.error("Admin projects PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update project." },
      { status: 500 }
    );
  }
}
