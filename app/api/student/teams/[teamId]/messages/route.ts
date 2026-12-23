import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
} from "@/lib/team-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc } = await assertTeamMembership(teamId, auth.student);
    const studentObjId = new ObjectId(auth.student.id);

    // Mark unread messages in this team as read for this student
    await db.collection("messages").updateMany(
      { teamId: teamDoc._id, readBy: { $ne: studentObjId } },
      { $addToSet: { readBy: studentObjId } }
    );

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({ success: true, workspace });
  } catch (error) {
    return handleTeamError(error, "Unable to load messages.");
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc, myRole } = await assertTeamMembership(
      teamId,
      auth.student
    );

    const body = (await request.json()) as {
      content?: unknown;
      replyToMessageId?: unknown;
      sharedDocumentId?: unknown;
    };

    const content =
      typeof body.content === "string" ? body.content.trim() : "";

    let attachment: {
      documentId: string;
      fileId: string;
      fileName: string;
      fileSize: number;
      mimeType: string;
    } | null = null;

    if (
      typeof body.sharedDocumentId === "string" &&
      ObjectId.isValid(body.sharedDocumentId)
    ) {
      const doc = await db.collection("shared_documents").findOne({
        _id: new ObjectId(body.sharedDocumentId),
        teamId: teamDoc._id,
      });
      if (doc) {
        attachment = {
          documentId: doc._id.toString(),
          fileId: String(doc.fileId ?? ""),
          fileName: String(doc.fileName ?? "document"),
          fileSize: typeof doc.fileSize === "number" ? doc.fileSize : 0,
          mimeType: String(doc.mimeType ?? "application/octet-stream"),
        };
      }
    }

    if (!content && !attachment) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a message or attach a shared team document.",
        },
        { status: 400 }
      );
    }

    let replyToMessageId: string | null = null;
    let replyToPreview: string | null = null;
    if (
      typeof body.replyToMessageId === "string" &&
      ObjectId.isValid(body.replyToMessageId)
    ) {
      const targetMsg = await db.collection("messages").findOne({
        _id: new ObjectId(body.replyToMessageId),
        teamId: teamDoc._id,
      });
      if (targetMsg) {
        replyToMessageId = targetMsg._id.toString();
        const sender =
          typeof targetMsg.senderName === "string"
            ? targetMsg.senderName
            : "Member";
        const snippet =
          typeof targetMsg.content === "string"
            ? targetMsg.content.slice(0, 70)
            : "";
        replyToPreview = `${sender}: ${snippet}`;
      }
    }

    const now = new Date();
    const senderObjId = new ObjectId(auth.student.id);

    await db.collection("messages").insertOne({
      teamId: teamDoc._id,
      senderId: senderObjId,
      senderName: auth.student.fullName,
      senderRole: myRole,
      content: content.slice(0, 2000),
      replyToMessageId,
      replyToPreview,
      attachment,
      readBy: [senderObjId],
      createdAt: now,
    });

    // Notify other active team members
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
          title: `New message in ${teamDoc.name}`,
          message: `${auth.student.fullName}: ${
            content
              ? content.slice(0, 90)
              : `Shared ${attachment?.fileName ?? "a file"}`
          }`,
          read: false,
          href: "/student/team-collaboration",
          createdAt: now,
        }))
      );
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      { success: true, message: "Message sent.", workspace },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to send message.");
  }
}
