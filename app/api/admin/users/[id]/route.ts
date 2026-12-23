import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { logAdminAction, safeObjectId, str } from "@/lib/admin-dashboard";
import { ADMIN_CREATABLE_ROLES, ROLE_LABELS } from "@/lib/admin-types";

const ALLOWED_ROLE_SET = new Set<string>(ADMIN_CREATABLE_ROLES.map((r) => r.value));

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const oid = safeObjectId(id);
    if (!oid) {
      return NextResponse.json(
        { success: false, message: "Invalid user ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.isActive === "boolean") {
      if (id === auth.admin.id && body.isActive === false) {
        return NextResponse.json(
          { success: false, message: "You cannot deactivate your own admin account." },
          { status: 400 }
        );
      }
      updates.isActive = body.isActive;
    }

    if (typeof body.role === "string") {
      const role = body.role.trim().toLowerCase();
      if (!ALLOWED_ROLE_SET.has(role)) {
        return NextResponse.json(
          { success: false, message: "Invalid role." },
          { status: 400 }
        );
      }
      if (id === auth.admin.id && role !== "admin") {
        return NextResponse.json(
          { success: false, message: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }
      updates.role = role;
    }

    if (typeof body.institution === "string") {
      updates.institution = body.institution.trim();
    }

    if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
      updates.fullName = body.fullName.trim();
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const target = await db
      .collection("users")
      .findOne({ _id: oid }, { projection: { fullName: 1, email: 1, role: 1 } });

    if (!target) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    await db.collection("users").updateOne({ _id: oid }, { $set: updates });

    const changes: string[] = [];
    if (typeof updates.isActive === "boolean") {
      changes.push(updates.isActive ? "activated" : "deactivated");
    }
    if (typeof updates.role === "string") {
      changes.push(`role set to ${ROLE_LABELS[updates.role] ?? updates.role}`);
    }

    await logAdminAction(db, {
      admin: auth.admin,
      type: "admin_action",
      title: "User account updated",
      description: `${str(target.fullName) || str(target.email)} (${
        changes.join(", ") || "details updated"
      }).`,
      subject: str(target.fullName) || str(target.email),
      entityType: "user",
      entityId: id,
      href: "/admin/users",
    });

    return NextResponse.json({
      success: true,
      message: "User updated successfully.",
    });
  } catch (error) {
    console.error("Admin users PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const oid = safeObjectId(id);
    if (!oid) {
      return NextResponse.json(
        { success: false, message: "Invalid user ID." },
        { status: 400 }
      );
    }

    if (id === auth.admin.id) {
      return NextResponse.json(
        { success: false, message: "You cannot delete your own admin account." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const target = await db
      .collection("users")
      .findOne({ _id: oid }, { projection: { fullName: 1, email: 1 } });

    if (!target) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    await db.collection("users").deleteOne({ _id: oid });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "admin_action",
      title: "User account removed",
      description: `Removed account for ${str(target.email)}.`,
      subject: str(target.fullName) || str(target.email),
      entityType: "user",
      entityId: id,
      href: "/admin/users",
    });

    return NextResponse.json({
      success: true,
      message: "User removed successfully.",
    });
  } catch (error) {
    console.error("Admin users DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete user." },
      { status: 500 }
    );
  }
}
