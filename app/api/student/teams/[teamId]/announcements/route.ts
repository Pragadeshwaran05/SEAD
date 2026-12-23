import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc } = await assertTeamMembership(teamId, auth.student);

    const body = (await request.json()) as {
      title?: unknown;
      message?: unknown;
      priority?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const priority = body.priority === "Important" ? "Important" : "Normal";

    if (!title || title.length < 3 || title.length > 150) {
      return NextResponse.json(
        {
          success: false,
          message: "Announcement title must be 3–150 characters.",
        },
        { status: 400 }
      );
    }

    if (!message || message.length < 5 || message.length > 1500) {
      return NextResponse.json(
        {
          success: false,
          message: "Announcement message must be 5–1500 characters.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const actorObjId = new ObjectId(auth.student.id);

    await db.collection("announcements").insertOne({
      teamId: teamDoc._id,
      title,
      message,
      priority,
      postedByUserId: actorObjId,
      postedByName: auth.student.fullName,
      createdAt: now,
    });

    await logTeamActivity(db, {
      teamId: teamDoc._id as ObjectId,
      type: "announcement_posted",
      title: "Announcement posted",
      description: `${auth.student.fullName}: ${title}`,
      actorUserId: actorObjId,
      actorName: auth.student.fullName,
    });

    // Notify teammates
    const members = await db
      .collection("team_members")
      .find({ teamId: teamDoc._id, userId: { $ne: null } })
      .toArray();
    const otherUserIds = members
      .map((m) => m.userId)
      .filter(
        (id): id is ObjectId =>
          id instanceof ObjectId && id.toString() !== auth.student.id
      );

    if (otherUserIds.length > 0) {
      await db.collection("notifications").insertMany(
        otherUserIds.map((uid) => ({
          studentId: uid,
          userId: uid,
          title: `Announcement in ${teamDoc.name}`,
          message: `${title} — posted by ${auth.student.fullName}`,
          read: false,
          href: "/student/team-collaboration",
          createdAt: now,
        }))
      );
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      { success: true, message: "Announcement posted.", workspace },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to post announcement.");
  }
}
