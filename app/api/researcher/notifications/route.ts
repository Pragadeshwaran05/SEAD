import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { getResearcherNotifications } from "@/lib/researcher-dashboard";
import { rObjId, userIdCandidates } from "@/lib/researcher-utils";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 40));
    const category = (searchParams.get("category") ?? "all").toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const cols = await db.listCollections({}, { nameOnly: true }).toArray();
    const existing = new Set(cols.map((c) => c.name));

    const result = await getResearcherNotifications(db, existing, auth.researcher.id, limit);
    const filtered =
      category === "all"
        ? result.items
        : result.items.filter((i) => i.category.toLowerCase() === category);

    return NextResponse.json({
      success: true,
      items: filtered,
      unreadCount: result.unreadCount,
    });
  } catch (error) {
    console.error("Researcher notifications GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load notifications." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => ({}))) as { id?: string; markAllRead?: boolean };
    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);
    const ownershipFilter = {
      $or: [
        { userId: { $in: candidates } },
        { researcherId: { $in: candidates } },
        { recipientId: { $in: candidates } },
      ],
    };

    if (body.markAllRead) {
      await db.collection("notifications").updateMany(ownershipFilter, {
        $set: { read: true, readAt: new Date() },
      });
      return NextResponse.json({ success: true, message: "All notifications marked read." });
    }

    const oid = typeof body.id === "string" ? rObjId(body.id) : null;
    if (!oid) {
      return NextResponse.json({ success: false, message: "Invalid notification ID." }, { status: 400 });
    }

    await db.collection("notifications").updateOne(
      { _id: oid, ...ownershipFilter },
      { $set: { read: true, readAt: new Date() } }
    );
    return NextResponse.json({ success: true, message: "Notification marked read." });
  } catch (error) {
    console.error("Researcher notifications PATCH error:", error);
    return NextResponse.json({ success: false, message: "Unable to update notifications." }, { status: 500 });
  }
}
