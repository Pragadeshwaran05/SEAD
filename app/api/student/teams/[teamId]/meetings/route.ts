import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";
import { MEETING_STATUSES, type MeetingMode } from "@/lib/team-types";

function isValidMeetingUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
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
    const { db, teamDoc } = await assertTeamMembership(teamId, auth.student);

    const body = (await request.json()) as {
      title?: unknown;
      description?: unknown;
      agenda?: unknown;
      date?: unknown;
      startTime?: unknown;
      endTime?: unknown;
      mode?: unknown;
      meetingLink?: unknown;
      location?: unknown;
      participants?: unknown;
      reminderMinutes?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const date = typeof body.date === "string" ? body.date.trim() : "";
    const startTime =
      typeof body.startTime === "string" ? body.startTime.trim() : "";
    const endTime = typeof body.endTime === "string" ? body.endTime.trim() : "";
    const mode: MeetingMode = body.mode === "Offline" ? "Offline" : "Online";
    const meetingLink =
      typeof body.meetingLink === "string" ? body.meetingLink.trim() : "";
    const location =
      typeof body.location === "string" ? body.location.trim() : "";

    if (!title || title.length < 3 || title.length > 140) {
      return NextResponse.json(
        { success: false, message: "Meeting title must be 3–140 characters." },
        { status: 400 }
      );
    }

    if (!date || !startTime || !endTime) {
      return NextResponse.json(
        {
          success: false,
          message: "Date, start time, and end time are required.",
        },
        { status: 400 }
      );
    }

    const startDateTime = new Date(`${date}T${startTime}`);
    const endDateTime = new Date(`${date}T${endTime}`);
    if (
      Number.isNaN(startDateTime.getTime()) ||
      Number.isNaN(endDateTime.getTime()) ||
      endDateTime <= startDateTime
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "End time must be after start time on a valid date.",
        },
        { status: 400 }
      );
    }

    if (mode === "Online") {
      if (!meetingLink || !isValidMeetingUrl(meetingLink)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Enter a valid http:// or https:// meeting link for online meetings.",
          },
          { status: 400 }
        );
      }
    } else if (!location) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a room or physical location for offline meetings.",
        },
        { status: 400 }
      );
    }

    const participants = Array.isArray(body.participants)
      ? body.participants.filter(
          (p): p is string => typeof p === "string" && p.trim().length > 0
        )
      : ["All Team Members"];

    const now = new Date();
    const actorObjId = new ObjectId(auth.student.id);

    await db.collection("meetings").insertOne({
      teamId: teamDoc._id,
      title,
      description:
        typeof body.description === "string" ? body.description.trim() : "",
      agenda: typeof body.agenda === "string" ? body.agenda.trim() : "",
      date,
      startTime,
      endTime,
      startDateTime,
      endDateTime,
      mode,
      meetingLink: mode === "Online" ? meetingLink : null,
      location: mode === "Offline" ? location : location || "Online",
      participants,
      reminderMinutes:
        typeof body.reminderMinutes === "number" ? body.reminderMinutes : 15,
      status: "Scheduled",
      createdByUserId: actorObjId,
      createdByName: auth.student.fullName,
      createdAt: now,
      updatedAt: now,
    });

    await logTeamActivity(db, {
      teamId: teamDoc._id as ObjectId,
      type: "meeting_scheduled",
      title: "Meeting scheduled",
      description: `${title} on ${date} at ${startTime}`,
      actorUserId: actorObjId,
      actorName: auth.student.fullName,
    });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      { success: true, message: "Meeting scheduled.", workspace },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to schedule meeting.");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc } = await assertTeamMembership(teamId, auth.student);

    const body = (await request.json()) as {
      meetingId?: unknown;
      status?: unknown;
      date?: unknown;
      startTime?: unknown;
      endTime?: unknown;
    };

    if (
      typeof body.meetingId !== "string" ||
      !ObjectId.isValid(body.meetingId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid meeting ID." },
        { status: 400 }
      );
    }

    const meetingObjId = new ObjectId(body.meetingId);
    const existing = await db.collection("meetings").findOne({
      _id: meetingObjId,
      teamId: teamDoc._id,
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Meeting not found." },
        { status: 404 }
      );
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (
      typeof body.status === "string" &&
      (MEETING_STATUSES as readonly string[]).includes(body.status)
    ) {
      updates.status = body.status;
    }

    if (
      typeof body.date === "string" &&
      typeof body.startTime === "string" &&
      typeof body.endTime === "string" &&
      body.date &&
      body.startTime &&
      body.endTime
    ) {
      const start = new Date(`${body.date}T${body.startTime}`);
      const end = new Date(`${body.date}T${body.endTime}`);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start) {
        updates.date = body.date;
        updates.startTime = body.startTime;
        updates.endTime = body.endTime;
        updates.startDateTime = start;
        updates.endDateTime = end;
      }
    }

    await db
      .collection("meetings")
      .updateOne({ _id: meetingObjId }, { $set: updates });

    if (updates.status === "Completed" && existing.status !== "Completed") {
      await logTeamActivity(db, {
        teamId: teamDoc._id as ObjectId,
        type: "meeting_completed",
        title: "Meeting completed",
        description: `Completed meeting "${existing.title}"`,
        actorUserId: new ObjectId(auth.student.id),
        actorName: auth.student.fullName,
      });
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Meeting updated.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to update meeting.");
  }
}
