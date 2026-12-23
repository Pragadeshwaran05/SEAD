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
import type { AdminPaperRecord } from "@/lib/admin-types";

const ALLOWED_STATUSES = [
  "submitted",
  "under_review",
  "revision_requested",
  "published",
  "rejected",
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

    if (!existing.has("papers")) {
      return NextResponse.json({ success: true, items: [], total: 0 });
    }

    const docs = await db
      .collection("papers")
      .find({})
      .sort({ submittedAt: -1, createdAt: -1 })
      .limit(200)
      .toArray();

    const items: AdminPaperRecord[] = docs
      .map((doc) => ({
        id: doc._id.toString(),
        title: str(doc.title) || "Untitled Paper",
        authors: str(doc.authors) || "Unknown Author",
        domain: str(doc.domain) || "General Research",
        journal: strOrNull(doc.journal),
        status: str(doc.status) || "submitted",
        submissionId: strOrNull(doc.submissionId),
        submittedAt: toIsoOrNull(doc.submittedAt) ?? toIsoOrNull(doc.createdAt),
        publishedAt: toIsoOrNull(doc.publishedAt),
        updatedAt: toIsoOrNull(doc.updatedAt) ?? toIsoOrNull(doc.createdAt),
      }))
      .filter((p) => {
        if (statusFilter && statusFilter !== "all") {
          if (p.status.toLowerCase() !== statusFilter) return false;
        }
        if (query) {
          return (
            p.title.toLowerCase().includes(query) ||
            p.authors.toLowerCase().includes(query) ||
            p.domain.toLowerCase().includes(query)
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Admin papers GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load research papers." },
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
    const authors = str(body?.authors);
    const domain = str(body?.domain) || "General Research";
    const journal = str(body?.journal);
    const abstract = str(body?.abstract);
    const status = ALLOWED_STATUSES.includes(str(body?.status).toLowerCase())
      ? str(body?.status).toLowerCase()
      : "submitted";

    if (!title || !authors) {
      return NextResponse.json(
        { success: false, message: "Paper title and authors are required." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();

    const res = await db.collection("papers").insertOne({
      title,
      authors,
      domain,
      journal: journal || null,
      abstract: abstract || null,
      status,
      submittedAt: now,
      publishedAt: status === "published" ? now : null,
      createdAt: now,
      updatedAt: now,
      createdByAdminId: auth.admin.id,
    });

    await logAdminAction(db, {
      admin: auth.admin,
      type: status === "published" ? "paper_published" : "paper_submitted",
      title: status === "published" ? "Paper published" : "Research paper added",
      description: `${title} by ${authors}.`,
      subject: title,
      entityType: "paper",
      entityId: res.insertedId.toString(),
      href: "/admin/papers",
    });

    return NextResponse.json(
      { success: true, message: "Research paper recorded.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin papers POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to record research paper." },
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
    const status = str(body?.status).toLowerCase();

    if (!oid || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid paper ID or status." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const doc = await db.collection("papers").findOne({ _id: oid }, { projection: { title: 1 } });
    if (!doc) {
      return NextResponse.json(
        { success: false, message: "Paper not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const setFields: Record<string, unknown> = { status, updatedAt: now };
    if (status === "published") setFields.publishedAt = now;

    await db.collection("papers").updateOne({ _id: oid }, { $set: setFields });

    await logAdminAction(db, {
      admin: auth.admin,
      type: status === "published" ? "paper_published" : status === "rejected" ? "submission_rejected" : "admin_action",
      title: status === "published" ? "Paper published" : "Paper status updated",
      description: `${str(doc.title)} status updated to ${status.replace("_", " ")}.`,
      subject: str(doc.title),
      entityType: "paper",
      entityId: oid.toString(),
      href: "/admin/papers",
    });

    return NextResponse.json({ success: true, message: "Paper updated." });
  } catch (error) {
    console.error("Admin papers PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update paper." },
      { status: 500 }
    );
  }
}
