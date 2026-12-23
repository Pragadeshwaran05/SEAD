import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";
import {
  TEAM_STATUSES,
  TEAM_VISIBILITIES,
  type TeamStatus,
} from "@/lib/team-types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({ success: true, workspace });
  } catch (error) {
    return handleTeamError(error, "Unable to load team workspace.");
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

    if (!isLeader) {
      return NextResponse.json(
        {
          success: false,
          message: "Only the Team Leader can update team settings.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      name?: unknown;
      projectTitle?: unknown;
      researchDomain?: unknown;
      description?: unknown;
      objectives?: unknown;
      maxMembers?: unknown;
      visibility?: unknown;
      joinRequestsEnabled?: unknown;
      status?: unknown;
    };

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    let statusChangedTo: TeamStatus | null = null;

    if (typeof body.name === "string" && body.name.trim()) {
      const n = body.name.trim().slice(0, 80);
      updates.name = n;
      updates.teamName = n;
    }
    if (typeof body.projectTitle === "string" && body.projectTitle.trim()) {
      updates.projectTitle = body.projectTitle.trim().slice(0, 150);
    }
    if (typeof body.researchDomain === "string" && body.researchDomain.trim()) {
      updates.researchDomain = body.researchDomain.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      const desc = body.description.trim().slice(0, 600);
      updates.description = desc;
      updates.teamDescription = desc;
    }
    if (typeof body.objectives === "string") {
      updates.objectives = body.objectives.trim().slice(0, 600);
    }
    if (typeof body.maxMembers === "number") {
      const currentCount = await db
        .collection("team_members")
        .countDocuments({ teamId: teamDoc._id });
      const nextMax = Math.round(body.maxMembers);
      if (nextMax < Math.max(2, currentCount) || nextMax > 15) {
        return NextResponse.json(
          {
            success: false,
            message: `Max members must be between ${Math.max(
              2,
              currentCount
            )} and 15.`,
          },
          { status: 400 }
        );
      }
      updates.maxMembers = nextMax;
    }
    if (
      typeof body.visibility === "string" &&
      (TEAM_VISIBILITIES as readonly string[]).includes(body.visibility)
    ) {
      updates.visibility = body.visibility;
    }
    if (typeof body.joinRequestsEnabled === "boolean") {
      updates.joinRequestsEnabled = body.joinRequestsEnabled;
    }
    if (
      typeof body.status === "string" &&
      (TEAM_STATUSES as readonly string[]).includes(body.status)
    ) {
      updates.status = body.status;
      if (body.status !== teamDoc.status) {
        statusChangedTo = body.status as TeamStatus;
      }
    }

    await db
      .collection("teams")
      .updateOne({ _id: teamDoc._id }, { $set: updates });

    if (statusChangedTo) {
      await logTeamActivity(db, {
        teamId: teamDoc._id as ObjectId,
        type: "project_status_changed",
        title: "Team status updated",
        description: `${auth.student.fullName} changed team status to ${statusChangedTo}`,
        actorUserId: new ObjectId(auth.student.id),
        actorName: auth.student.fullName,
      });
    }

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Team settings updated.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to update team settings.");
  }
}
