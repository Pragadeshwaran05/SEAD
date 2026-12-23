import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getExistingCollections,
  logAdminAction,
  str,
  strOrNull,
  toIsoOrNull,
} from "@/lib/admin-dashboard";
import { ADMIN_CREATABLE_ROLES, ROLE_LABELS, type AdminUserRecord } from "@/lib/admin-types";

const ALLOWED_ROLE_SET = new Set<string>(ADMIN_CREATABLE_ROLES.map((r) => r.value));

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const roleFilter = (searchParams.get("role") ?? "all").trim().toLowerCase();
    const query = (searchParams.get("q") ?? "").trim();
    const statusFilter = (searchParams.get("status") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    if (!existing.has("users")) {
      return NextResponse.json({ success: true, items: [], total: 0 });
    }

    const conditions: Record<string, unknown>[] = [];
    if (roleFilter && roleFilter !== "all") {
      conditions.push({ role: roleFilter });
    }
    if (statusFilter === "active") {
      conditions.push({ isActive: true });
    } else if (statusFilter === "inactive") {
      conditions.push({ isActive: false });
    }
    if (query) {
      const regex = new RegExp(escapeRegex(query), "i");
      conditions.push({
        $or: [{ fullName: regex }, { email: regex }, { institution: regex }],
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};
    const docs = await db
      .collection("users")
      .find(filter, { projection: { passwordHash: 0, password: 0 } })
      .sort({ createdAt: -1 })
      .limit(300)
      .toArray();

    // Enrich with real submission & team counts where applicable
    const submissionCounts = new Map<string, number>();
    const teamCounts = new Map<string, number>();

    if (existing.has("research_submissions")) {
      const sRows = await db
        .collection("research_submissions")
        .aggregate<{ _id: unknown; count: number }>([
          { $match: { status: { $ne: "draft" } } },
          { $group: { _id: "$studentId", count: { $sum: 1 } } },
        ])
        .toArray();
      for (const r of sRows) {
        const key = strOrNull(r._id);
        if (key) submissionCounts.set(key, r.count);
      }
    }

    if (existing.has("team_members")) {
      const tRows = await db
        .collection("team_members")
        .aggregate<{ _id: unknown; count: number }>([
          { $group: { _id: "$userId", count: { $sum: 1 } } },
        ])
        .toArray();
      for (const r of tRows) {
        const key = strOrNull(r._id);
        if (key) teamCounts.set(key, r.count);
      }
    }

    const items: AdminUserRecord[] = docs.map((u) => {
      const id = u._id.toString();
      return {
        id,
        fullName: str(u.fullName) || "SEAD User",
        email: str(u.email),
        phone: strOrNull(u.phone),
        institution: strOrNull(u.institution),
        role: str(u.role) || "student",
        isActive: u.isActive === true,
        avatarUrl: strOrNull(u.avatarUrl),
        createdAt: toIsoOrNull(u.createdAt),
        submissionsCount: submissionCounts.get(id) ?? 0,
        teamsCount: teamCounts.get(id) ?? 0,
      };
    });

    return NextResponse.json({
      success: true,
      items,
      total: items.length,
    });
  } catch (error) {
    console.error("Admin users GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load users." },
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

    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid request payload." },
        { status: 400 }
      );
    }

    const fullName = str(body.fullName);
    const email = str(body.email).toLowerCase();
    const phone = str(body.phone);
    const institution = str(body.institution);
    const role = str(body.role).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const isActive = body.isActive !== false;

    if (!fullName || fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json(
        { success: false, message: "Enter a valid full name (2–120 characters)." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLE_SET.has(role)) {
      return NextResponse.json(
        { success: false, message: "Select a valid user role." },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { success: false, message: "Password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const users = db.collection("users");

    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();

    const insertRes = await users.insertOne({
      fullName,
      email,
      phone,
      institution,
      role,
      passwordHash,
      isActive,
      createdAt: now,
      createdByAdminId: auth.admin.id,
    });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "user_registered",
      title: "New user added by admin",
      description: `${ROLE_LABELS[role] ?? role} account created${
        institution ? ` (${institution})` : ""
      }.`,
      subject: fullName,
      entityType: "user",
      entityId: insertRes.insertedId.toString(),
      href: "/admin/users",
    });

    await db.collection("notifications").insertOne({
      audience: "admin",
      title: "New user registered",
      message: `${fullName} was added as ${ROLE_LABELS[role] ?? role}.`,
      category: "users",
      read: false,
      href: "/admin/users",
      createdAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "User account created successfully.",
        user: {
          id: insertRes.insertedId.toString(),
          fullName,
          email,
          phone: phone || null,
          institution: institution || null,
          role,
          isActive,
          avatarUrl: null,
          createdAt: now.toISOString(),
        } satisfies AdminUserRecord,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin users POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create user account." },
      { status: 500 }
    );
  }
}
