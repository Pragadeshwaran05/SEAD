import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import type { ResearcherSettingsData } from "@/lib/researcher-types";

const DEFAULT_SETTINGS: ResearcherSettingsData = {
  emailNotifications: true,
  collaborationAlerts: true,
  reviewerAlerts: true,
  deadlineReminders: true,
  profileVisibility: "institution",
  showEmailPublicly: false,
  showOrcidPublicly: true,
  twoFactorHintEnabled: false,
};

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const doc = await db.collection("researcher_profiles").findOne(
      { userId: new ObjectId(auth.researcher.id) },
      { projection: { settings: 1 } }
    );
    const saved = (doc?.settings ?? {}) as Partial<ResearcherSettingsData>;
    return NextResponse.json({
      success: true,
      settings: { ...DEFAULT_SETTINGS, ...saved },
    });
  } catch (error) {
    console.error("Researcher settings GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load settings." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const oid = new ObjectId(auth.researcher.id);

    // Password change branch
    if (typeof body.newPassword === "string" && body.newPassword) {
      const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
      if (body.newPassword.length < 8 || body.newPassword.length > 128) {
        return NextResponse.json(
          { success: false, message: "New password must be 8–128 characters." },
          { status: 400 }
        );
      }
      const userDoc = await db.collection("users").findOne({ _id: oid }, { projection: { passwordHash: 1 } });
      if (!userDoc || typeof userDoc.passwordHash !== "string") {
        return NextResponse.json({ success: false, message: "Unable to verify current password." }, { status: 400 });
      }
      const ok = await bcrypt.compare(currentPassword, userDoc.passwordHash);
      if (!ok) {
        return NextResponse.json({ success: false, message: "Current password is incorrect." }, { status: 400 });
      }
      const passwordHash = await bcrypt.hash(body.newPassword, 12);
      await db.collection("users").updateOne({ _id: oid }, { $set: { passwordHash, updatedAt: new Date() } });
      return NextResponse.json({ success: true, message: "Password updated securely." });
    }

    const visibility =
      body.profileVisibility === "public" || body.profileVisibility === "private"
        ? body.profileVisibility
        : "institution";

    const settings: ResearcherSettingsData = {
      emailNotifications: Boolean(body.emailNotifications),
      collaborationAlerts: Boolean(body.collaborationAlerts),
      reviewerAlerts: Boolean(body.reviewerAlerts),
      deadlineReminders: Boolean(body.deadlineReminders),
      profileVisibility: visibility,
      showEmailPublicly: Boolean(body.showEmailPublicly),
      showOrcidPublicly: Boolean(body.showOrcidPublicly),
      twoFactorHintEnabled: Boolean(body.twoFactorHintEnabled),
    };

    await db.collection("researcher_profiles").updateOne(
      { userId: oid },
      { $set: { userId: oid, settings, updatedAt: new Date() } },
      { upsert: true }
    );

    return NextResponse.json({ success: true, message: "Preferences saved.", settings });
  } catch (error) {
    console.error("Researcher settings PATCH error:", error);
    return NextResponse.json({ success: false, message: "Unable to save settings." }, { status: 500 });
  }
}
