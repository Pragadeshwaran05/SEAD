import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";
import { TEAM_ROLES, type TeamRole } from "@/lib/team-types";

export async function POST(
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
          message: "Only the Team Leader can add team members.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      email?: unknown;
      fullName?: unknown;
      institution?: unknown;
      department?: unknown;
      skills?: unknown;
      role?: unknown;
    };

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, message: "Enter a valid member email address." },
        { status: 400 }
      );
    }

    const existing = await db.collection("team_members").findOne({
      teamId: teamDoc._id,
      email,
    });
    if (existing) {
      return NextResponse.json(
        { success: false, message: "This member is already in the team." },
        { status: 409 }
      );
    }

    const matchedUser = await db
      .collection("users")
      .findOne({ email, isActive: true });

    const fullName =
      (typeof matchedUser?.fullName === "string" && matchedUser.fullName) ||
      (typeof body.fullName === "string" && body.fullName.trim()) ||
      email.split("@")[0];

    const institution =
      (typeof matchedUser?.institution === "string" &&
        matchedUser.institution) ||
      (typeof body.institution === "string" && body.institution.trim()) ||
      "SEAD Partner Institution";

    const department =
      typeof body.department === "string" && body.department.trim()
        ? body.department.trim()
        : "Research";

    const skills =
      typeof body.skills === "string"
        ? body.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : Array.isArray(body.skills)
        ? body.skills.filter(
            (s): s is string => typeof s === "string" && s.trim().length > 0
          )
        : [];

    const roleRaw = typeof body.role === "string" ? body.role : "Research Member";
    const role: TeamRole =
      (TEAM_ROLES as readonly string[]).includes(roleRaw) &&
      roleRaw !== "Team Leader"
        ? (roleRaw as TeamRole)
        : "Research Member";

    const now = new Date();
    await db.collection("team_members").insertOne({
      teamId: teamDoc._id,
      userId: matchedUser?._id ?? null,
      email,
      fullName,
      institution,
      department,
      skills,
      role,
      status: matchedUser ? "active" : "invited",
      joinedAt: now,
      createdAt: now,
    });

    if (matchedUser?._id) {
      await db.collection("notifications").insertOne({
        studentId: matchedUser._id,
        userId: matchedUser._id,
        title: "Added to research team",
        message: `${auth.student.fullName} added you to team "${teamDoc.name}" as ${role}.`,
        read: false,
        href: "/student/team-collaboration",
        createdAt: now,
      });
    }

    await logTeamActivity(db, {
      teamId: teamDoc._id as ObjectId,
      type: "member_joined",
      title: "Team member added",
      description: `${fullName} joined as ${role}`,
      actorUserId: new ObjectId(auth.student.id),
      actorName: auth.student.fullName,
    });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      {
        success: true,
        message: `${fullName} added to team.`,
        workspace,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to add team member.");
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
        { success: false, message: "Only the Team Leader can update roles." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      memberId?: unknown;
      role?: unknown;
    };

    if (typeof body.memberId !== "string" || !ObjectId.isValid(body.memberId)) {
      return NextResponse.json(
        { success: false, message: "Invalid member ID." },
        { status: 400 }
      );
    }

    if (
      typeof body.role !== "string" ||
      !(TEAM_ROLES as readonly string[]).includes(body.role)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid team role." },
        { status: 400 }
      );
    }

    await db.collection("team_members").updateOne(
      { _id: new ObjectId(body.memberId), teamId: teamDoc._id },
      { $set: { role: body.role } }
    );

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Member role updated.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to update member role.");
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

    if (!isLeader) {
      return NextResponse.json(
        {
          success: false,
          message: "Only the Team Leader can remove members.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get("memberId");
    if (!memberId || !ObjectId.isValid(memberId)) {
      return NextResponse.json(
        { success: false, message: "Invalid member ID." },
        { status: 400 }
      );
    }

    const target = await db.collection("team_members").findOne({
      _id: new ObjectId(memberId),
      teamId: teamDoc._id,
    });

    if (!target) {
      return NextResponse.json(
        { success: false, message: "Member not found." },
        { status: 404 }
      );
    }

    if (target.role === "Team Leader") {
      return NextResponse.json(
        { success: false, message: "Team Leader cannot be removed." },
        { status: 400 }
      );
    }

    await db.collection("team_members").deleteOne({ _id: target._id });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Member removed.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to remove team member.");
  }
}
