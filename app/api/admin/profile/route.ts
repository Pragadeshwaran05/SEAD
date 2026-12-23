import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { logAdminAction, str } from "@/lib/admin-dashboard";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  return NextResponse.json({ success: true, admin: auth.admin });
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid profile payload." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const oid = new ObjectId(auth.admin.id);

    const setFields: Record<string, unknown> = { updatedAt: new Date() };

    if (typeof body.fullName === "string") {
      const name = body.fullName.trim();
      if (name.length < 2 || name.length > 120) {
        return NextResponse.json(
          { success: false, message: "Full name must be 2–120 characters." },
          { status: 400 }
        );
      }
      setFields.fullName = name;
    }

    if (typeof body.phone === "string") {
      setFields.phone = body.phone.trim();
    }

    if (typeof body.institution === "string") {
      setFields.institution = body.institution.trim();
    }

    if (typeof body.avatarUrl === "string") {
      const url = body.avatarUrl.trim();
      if (url && !/^https?:\/\//i.test(url) && !url.startsWith("/")) {
        return NextResponse.json(
          { success: false, message: "Avatar URL must start with https://, http://, or /." },
          { status: 400 }
        );
      }
      setFields.avatarUrl = url || null;
    }

    // Optional password change
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (newPassword) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        return NextResponse.json(
          { success: false, message: "New password must be 8–128 characters." },
          { status: 400 }
        );
      }
      const userDoc = await db
        .collection("users")
        .findOne({ _id: oid }, { projection: { passwordHash: 1 } });
      if (!userDoc || typeof userDoc.passwordHash !== "string") {
        return NextResponse.json(
          { success: false, message: "Unable to verify current password." },
          { status: 400 }
        );
      }
      const matches = await bcrypt.compare(currentPassword, userDoc.passwordHash);
      if (!matches) {
        return NextResponse.json(
          { success: false, message: "Current password is incorrect." },
          { status: 400 }
        );
      }
      setFields.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await db.collection("users").updateOne({ _id: oid }, { $set: setFields });

    await logAdminAction(db, {
      admin: auth.admin,
      type: "admin_action",
      title: "Admin profile updated",
      description: newPassword
        ? "Profile details and password updated."
        : "Administrator profile details updated.",
      subject: str(setFields.fullName) || auth.admin.fullName,
      entityType: "user",
      entityId: auth.admin.id,
      href: "/admin/profile",
    });

    return NextResponse.json({
      success: true,
      message: newPassword
        ? "Profile and password updated successfully."
        : "Profile updated successfully.",
    });
  } catch (error) {
    console.error("Admin profile PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update profile." },
      { status: 500 }
    );
  }
}
