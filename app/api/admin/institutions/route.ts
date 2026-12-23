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
import type { AdminInstitutionRecord } from "@/lib/admin-types";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const userCountMap = new Map<string, number>();
    const userDisplayName = new Map<string, string>();
    if (existing.has("users")) {
      const rows = await db
        .collection("users")
        .aggregate<{ _id: string; displayName: string; count: number }>([
          { $match: { institution: { $type: "string", $ne: "" } } },
          {
            $group: {
              _id: { $toLower: { $trim: { input: "$institution" } } },
              displayName: { $first: { $trim: { input: "$institution" } } },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray();
      for (const r of rows) {
        if (!r._id) continue;
        userCountMap.set(r._id, r.count);
        userDisplayName.set(r._id, r.displayName);
      }
    }

    const projectCountMap = new Map<string, number>();
    if (existing.has("projects")) {
      const rows = await db
        .collection("projects")
        .aggregate<{ _id: string; count: number }>([
          { $match: { institution: { $type: "string", $ne: "" } } },
          {
            $group: {
              _id: { $toLower: { $trim: { input: "$institution" } } },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray();
      for (const r of rows) {
        if (r._id) projectCountMap.set(r._id, r.count);
      }
    }

    const items: AdminInstitutionRecord[] = [];
    const seen = new Set<string>();

    if (existing.has("institutions")) {
      const docs = await db
        .collection("institutions")
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

      for (const doc of docs) {
        const name = str(doc.name);
        const norm = (str(doc.normalizedName) || name).toLowerCase();
        seen.add(norm);
        const rawStatus = str(doc.status);
        const status: AdminInstitutionRecord["status"] =
          rawStatus === "Verified" || rawStatus === "Suspended"
            ? rawStatus
            : "Pending";
        items.push({
          id: doc._id.toString(),
          name: name || "Unnamed Institution",
          location: strOrNull(doc.location),
          type: str(doc.type) || "University / College",
          status,
          contactEmail: strOrNull(doc.contactEmail),
          usersCount: userCountMap.get(norm) ?? 0,
          projectsCount: projectCountMap.get(norm) ?? 0,
          source: "collection",
          createdAt: toIsoOrNull(doc.createdAt),
        });
      }
    }

    // Include distinct institutions inferred from existing user profiles
    for (const [norm, displayName] of userDisplayName.entries()) {
      if (seen.has(norm)) continue;
      items.push({
        id: `derived-${encodeURIComponent(norm)}`,
        name: displayName,
        location: null,
        type: "From User Profiles",
        status: "Pending",
        contactEmail: null,
        usersCount: userCountMap.get(norm) ?? 0,
        projectsCount: projectCountMap.get(norm) ?? 0,
        source: "users",
        createdAt: null,
      });
    }

    const filtered = query
      ? items.filter(
          (i) =>
            i.name.toLowerCase().includes(query) ||
            (i.location ?? "").toLowerCase().includes(query)
        )
      : items;

    return NextResponse.json({
      success: true,
      items: filtered,
      total: filtered.length,
    });
  } catch (error) {
    console.error("Admin institutions GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load institutions." },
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

    const name = str(body?.name);
    const location = str(body?.location);
    const type = str(body?.type) || "University / College";
    const contactEmail = str(body?.contactEmail).toLowerCase();
    const status =
      body?.status === "Verified" || body?.status === "Suspended"
        ? body.status
        : "Pending";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, message: "Enter a valid institution name." },
        { status: 400 }
      );
    }

    const normalizedName = name.toLowerCase();
    const client = await clientPromise;
    const db = client.db("sead");
    const col = db.collection("institutions");

    const dup = await col.findOne({ normalizedName });
    if (dup) {
      return NextResponse.json(
        { success: false, message: "This institution is already registered." },
        { status: 409 }
      );
    }

    const now = new Date();
    const res = await col.insertOne({
      name,
      normalizedName,
      location: location || null,
      type,
      contactEmail: contactEmail || null,
      status,
      createdAt: now,
      createdByAdminId: auth.admin.id,
    });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "institution_registered",
      title: "New institution registered",
      description: `${name}${location ? ` (${location})` : ""} added to SEAD.`,
      subject: name,
      entityType: "institution",
      entityId: res.insertedId.toString(),
      href: "/admin/institutions",
    });

    return NextResponse.json(
      { success: true, message: "Institution registered successfully.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin institutions POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to register institution." },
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
    const id = str(body?.id);
    const oid = safeObjectId(id);
    const status = str(body?.status);

    if (!oid || !["Verified", "Pending", "Suspended"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid institution ID or status." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    await db
      .collection("institutions")
      .updateOne({ _id: oid }, { $set: { status, updatedAt: new Date() } });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "admin_action",
      title: "Institution status updated",
      description: `Set institution status to ${status}.`,
      entityType: "institution",
      entityId: id,
      href: "/admin/institutions",
    });

    return NextResponse.json({
      success: true,
      message: "Institution updated.",
    });
  } catch (error) {
    console.error("Admin institutions PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update institution." },
      { status: 500 }
    );
  }
}
