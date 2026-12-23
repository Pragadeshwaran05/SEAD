import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/team-types";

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
      assignedToMemberId?: unknown;
      priority?: unknown;
      startDate?: unknown;
      dueDate?: unknown;
      status?: unknown;
    };

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    if (!title || title.length < 3 || title.length > 160) {
      return NextResponse.json(
        { success: false, message: "Task title must be 3–160 characters." },
        { status: 400 }
      );
    }

    const priorityRaw = typeof body.priority === "string" ? body.priority : "Medium";
    const priority: TaskPriority = (
      TASK_PRIORITIES as readonly string[]
    ).includes(priorityRaw)
      ? (priorityRaw as TaskPriority)
      : "Medium";

    const statusRaw = typeof body.status === "string" ? body.status : "To Do";
    const status: TaskStatus = (TASK_STATUSES as readonly string[]).includes(
      statusRaw
    )
      ? (statusRaw as TaskStatus)
      : "To Do";

    let assignedToUserId: ObjectId | null = null;
    let assignedToEmail: string | null = null;
    let assignedToName = "Unassigned";

    if (
      typeof body.assignedToMemberId === "string" &&
      ObjectId.isValid(body.assignedToMemberId)
    ) {
      const member = await db.collection("team_members").findOne({
        _id: new ObjectId(body.assignedToMemberId),
        teamId: teamDoc._id,
      });
      if (member) {
        assignedToUserId =
          member.userId instanceof ObjectId ? member.userId : null;
        assignedToEmail =
          typeof member.email === "string" ? member.email : null;
        assignedToName =
          typeof member.fullName === "string"
            ? member.fullName
            : assignedToEmail ?? "Member";
      }
    }

    const startDate =
      typeof body.startDate === "string" && body.startDate
        ? new Date(body.startDate)
        : null;
    const dueDate =
      typeof body.dueDate === "string" && body.dueDate
        ? new Date(body.dueDate)
        : null;

    if (
      startDate &&
      dueDate &&
      !Number.isNaN(startDate.getTime()) &&
      !Number.isNaN(dueDate.getTime()) &&
      dueDate < startDate
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Due date cannot be earlier than start date.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const actorObjId = new ObjectId(auth.student.id);

    await db.collection("tasks").insertOne({
      teamId: teamDoc._id,
      projectId: teamDoc.projectId ?? null,
      projectTitle: teamDoc.projectTitle ?? "",
      studentId: assignedToUserId ?? actorObjId,
      assignedTo: assignedToUserId ?? null,
      assignedToUserId,
      assignedToEmail,
      assignedToName,
      assignedByUserId: actorObjId,
      assignedByName: auth.student.fullName,
      title,
      description,
      category: "Team Task",
      priority,
      status,
      startDate:
        startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
      dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
      submissionNotes: null,
      submissionFileId: null,
      submissionFileName: null,
      feedback: null,
      comments: [],
      createdAt: now,
      updatedAt: now,
    });

    await logTeamActivity(db, {
      teamId: teamDoc._id as ObjectId,
      type: assignedToName !== "Unassigned" ? "task_assigned" : "task_created",
      title:
        assignedToName !== "Unassigned" ? "Task assigned" : "Task created",
      description:
        assignedToName !== "Unassigned"
          ? `"${title}" assigned to ${assignedToName}`
          : `${auth.student.fullName} created task "${title}"`,
      actorUserId: actorObjId,
      actorName: auth.student.fullName,
    });

    if (
      assignedToUserId &&
      assignedToUserId.toString() !== auth.student.id
    ) {
      await db.collection("notifications").insertOne({
        studentId: assignedToUserId,
        userId: assignedToUserId,
        title: "New team task assigned",
        message: `${auth.student.fullName} assigned "${title}" to you in ${teamDoc.name}.`,
        read: false,
        href: "/student/team-collaboration",
        createdAt: now,
      });
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      { success: true, message: "Task created.", workspace },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to create task.");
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
    const { db, teamDoc, isLeader } = await assertTeamMembership(
      teamId,
      auth.student
    );

    const body = (await request.json()) as {
      taskId?: unknown;
      status?: unknown;
      title?: unknown;
      description?: unknown;
      priority?: unknown;
      dueDate?: unknown;
      assignedToMemberId?: unknown;
      submissionNotes?: unknown;
      feedback?: unknown;
      commentText?: unknown;
    };

    if (typeof body.taskId !== "string" || !ObjectId.isValid(body.taskId)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID." },
        { status: 400 }
      );
    }

    const taskObjId = new ObjectId(body.taskId);
    const existing = await db.collection("tasks").findOne({
      _id: taskObjId,
      teamId: teamDoc._id,
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Task not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const actorObjId = new ObjectId(auth.student.id);
    const updates: Record<string, unknown> = { updatedAt: now };

    const isAssignee =
      (existing.assignedToUserId instanceof ObjectId &&
        existing.assignedToUserId.toString() === auth.student.id) ||
      (typeof existing.assignedToEmail === "string" &&
        existing.assignedToEmail.toLowerCase() ===
          auth.student.email.toLowerCase());
    const isCreator =
      existing.assignedByUserId instanceof ObjectId &&
      existing.assignedByUserId.toString() === auth.student.id;

    if (
      typeof body.status === "string" &&
      (TASK_STATUSES as readonly string[]).includes(body.status)
    ) {
      // Only leader, creator, or assignee can transition status
      if (!isLeader && !isCreator && !isAssignee) {
        return NextResponse.json(
          {
            success: false,
            message: "You do not have permission to change this task status.",
          },
          { status: 403 }
        );
      }
      updates.status = body.status;
    }

    if (typeof body.submissionNotes === "string") {
      if (!isAssignee && !isLeader) {
        return NextResponse.json(
          {
            success: false,
            message: "Only the assigned student can submit work.",
          },
          { status: 403 }
        );
      }
      updates.submissionNotes = body.submissionNotes.trim();
      if (!updates.status) {
        updates.status = "Submitted";
      }
    }

    if (typeof body.feedback === "string" && isLeader) {
      updates.feedback = body.feedback.trim();
    }

    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim().slice(0, 160);
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (
      typeof body.priority === "string" &&
      (TASK_PRIORITIES as readonly string[]).includes(body.priority)
    ) {
      updates.priority = body.priority;
    }
    if (typeof body.dueDate === "string") {
      updates.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    }

    if (
      typeof body.assignedToMemberId === "string" &&
      ObjectId.isValid(body.assignedToMemberId)
    ) {
      const member = await db.collection("team_members").findOne({
        _id: new ObjectId(body.assignedToMemberId),
        teamId: teamDoc._id,
      });
      if (member) {
        updates.assignedToUserId =
          member.userId instanceof ObjectId ? member.userId : null;
        updates.assignedToEmail =
          typeof member.email === "string" ? member.email : null;
        updates.assignedToName =
          typeof member.fullName === "string" ? member.fullName : "Member";
        updates.studentId = updates.assignedToUserId ?? actorObjId;
      }
    }

    if (typeof body.commentText === "string" && body.commentText.trim()) {
      await db.collection("tasks").updateOne(
        { _id: taskObjId },
        {
          $push: {
            comments: {
              id: new ObjectId().toString(),
              authorId: auth.student.id,
              authorName: auth.student.fullName,
              text: body.commentText.trim().slice(0, 600),
              createdAt: now,
            } as never,
          },
          $set: updates,
        }
      );
    } else {
      await db.collection("tasks").updateOne({ _id: taskObjId }, { $set: updates });
    }

    if (updates.status === "Completed" && existing.status !== "Completed") {
      await logTeamActivity(db, {
        teamId: teamDoc._id as ObjectId,
        type: "task_completed",
        title: "Task completed",
        description: `${auth.student.fullName} completed "${existing.title}"`,
        actorUserId: actorObjId,
        actorName: auth.student.fullName,
      });
    } else if (
      updates.status === "Submitted" &&
      existing.status !== "Submitted"
    ) {
      await logTeamActivity(db, {
        teamId: teamDoc._id as ObjectId,
        type: "task_submitted",
        title: "Task work submitted",
        description: `${auth.student.fullName} submitted work for "${existing.title}"`,
        actorUserId: actorObjId,
        actorName: auth.student.fullName,
      });
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Task updated.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to update task.");
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc, isLeader } = await assertTeamMembership(
      teamId,
      auth.student
    );

    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get("taskId");
    if (!taskId || !ObjectId.isValid(taskId)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID." },
        { status: 400 }
      );
    }

    const task = await db.collection("tasks").findOne({
      _id: new ObjectId(taskId),
      teamId: teamDoc._id,
    });
    if (!task) {
      return NextResponse.json(
        { success: false, message: "Task not found." },
        { status: 404 }
      );
    }

    const isCreator =
      task.assignedByUserId instanceof ObjectId &&
      task.assignedByUserId.toString() === auth.student.id;

    if (!isLeader && !isCreator) {
      return NextResponse.json(
        {
          success: false,
          message: "Only the Team Leader or task creator can delete this task.",
        },
        { status: 403 }
      );
    }

    await db.collection("tasks").deleteOne({ _id: task._id });
    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);

    return NextResponse.json({
      success: true,
      message: "Task deleted.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to delete task.");
  }
}
