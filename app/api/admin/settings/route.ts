import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { logAdminAction, str, strOrNull, toIsoOrNull } from "@/lib/admin-dashboard";
import type { AdminSettingsData } from "@/lib/admin-types";

const DEFAULT_SETTINGS: AdminSettingsData = {
  platformName: "SEAD – Research & Internship Platform",
  supportEmail: "support@sead-platform.edu",
  allowSelfRegistration: true,
  requireEmailVerification: false,
  autoAssignReviewers: false,
  maxUploadSizeMb: 10,
  maintenanceMode: false,
  defaultSubmissionNotice:
    "All research submissions undergo administrative and peer review before publication.",
  updatedAt: null,
  updatedByName: null,
};

export async function GET() {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const doc = await db.collection("settings").findOne({ _id: "platform" as never });

    if (!doc) {
      return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
    }

    const settings: AdminSettingsData = {
      platformName: str(doc.platformName) || DEFAULT_SETTINGS.platformName,
      supportEmail: str(doc.supportEmail) || DEFAULT_SETTINGS.supportEmail,
      allowSelfRegistration:
        typeof doc.allowSelfRegistration === "boolean"
          ? doc.allowSelfRegistration
          : DEFAULT_SETTINGS.allowSelfRegistration,
      requireEmailVerification:
        typeof doc.requireEmailVerification === "boolean"
          ? doc.requireEmailVerification
          : DEFAULT_SETTINGS.requireEmailVerification,
      autoAssignReviewers:
        typeof doc.autoAssignReviewers === "boolean"
          ? doc.autoAssignReviewers
          : DEFAULT_SETTINGS.autoAssignReviewers,
      maxUploadSizeMb:
        typeof doc.maxUploadSizeMb === "number" && doc.maxUploadSizeMb > 0
          ? doc.maxUploadSizeMb
          : DEFAULT_SETTINGS.maxUploadSizeMb,
      maintenanceMode:
        typeof doc.maintenanceMode === "boolean"
          ? doc.maintenanceMode
          : DEFAULT_SETTINGS.maintenanceMode,
      defaultSubmissionNotice:
        str(doc.defaultSubmissionNotice) || DEFAULT_SETTINGS.defaultSubmissionNotice,
      updatedAt: toIsoOrNull(doc.updatedAt),
      updatedByName: strOrNull(doc.updatedByName),
    };

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Admin settings GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Partial<AdminSettingsData> | null;
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid settings payload." },
        { status: 400 }
      );
    }

    const maxUploadSizeMb =
      typeof body.maxUploadSizeMb === "number"
        ? Math.max(1, Math.min(100, Math.round(body.maxUploadSizeMb)))
        : DEFAULT_SETTINGS.maxUploadSizeMb;

    const now = new Date();
    const updateDoc = {
      platformName: str(body.platformName) || DEFAULT_SETTINGS.platformName,
      supportEmail: str(body.supportEmail) || DEFAULT_SETTINGS.supportEmail,
      allowSelfRegistration: Boolean(body.allowSelfRegistration),
      requireEmailVerification: Boolean(body.requireEmailVerification),
      autoAssignReviewers: Boolean(body.autoAssignReviewers),
      maxUploadSizeMb,
      maintenanceMode: Boolean(body.maintenanceMode),
      defaultSubmissionNotice:
        str(body.defaultSubmissionNotice) || DEFAULT_SETTINGS.defaultSubmissionNotice,
      updatedAt: now,
      updatedByAdminId: auth.admin.id,
      updatedByName: auth.admin.fullName,
    };

    const client = await clientPromise;
    const db = client.db("sead");
    await db
      .collection("settings")
      .updateOne(
        { _id: "platform" as never },
        { $set: updateDoc },
        { upsert: true }
      );

    await logAdminAction(db, {
      admin: auth.admin,
      type: "admin_action",
      title: "System settings updated",
      description: "Platform configuration settings were saved.",
      entityType: "settings",
      entityId: "platform",
      href: "/admin/settings",
    });

    return NextResponse.json({
      success: true,
      message: "System settings saved successfully.",
      settings: {
        ...updateDoc,
        updatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    console.error("Admin settings PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save system settings." },
      { status: 500 }
    );
  }
}
