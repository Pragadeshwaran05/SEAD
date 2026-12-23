import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getAdminNotifications,
  getExistingCollections,
  safeObjectId,
} from "@/lib/admin-dashboard";

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 30));

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const { items, unreadCount } = await getAdminNotifications(
      db,
      existing,
      auth.admin.id,
      limit
    );

    return NextResponse.json({
      success: true,
      items,
      unreadCount,
    });
  } catch (error) {
    console.error("Admin notifications GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load notifications." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      markAllRead?: boolean;
    };

    const client = await clientPromise;
    const db = client.db("sead");
    const collection = db.collection("notifications");

    if (body.markAllRead) {
      await collection.updateMany(
        { $or: [{ read: { $ne: true } }, { read: { $exists: false } }] },
        { $set: { read: true, readAt: new Date() } }
      );
      return NextResponse.json({
        success: true,
        message: "All notifications marked as read.",
      });
    }

    if (typeof body.id === "string") {
      const oid = safeObjectId(body.id);
      if (!oid) {
        return NextResponse.json(
          { success: false, message: "Invalid notification ID." },
          { status: 400 }
        );
      }
      await collection.updateOne(
        { _id: oid },
        { $set: { read: true, readAt: new Date() } }
      );
      return NextResponse.json({
        success: true,
        message: "Notification marked as read.",
      });
    }

    return NextResponse.json(
      { success: false, message: "Specify a notification ID or markAllRead." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Admin notifications PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update notifications." },
      { status: 500 }
    );
  }
}
