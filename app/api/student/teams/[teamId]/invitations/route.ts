import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  generateInvitationCode,
  hashInvitationCode,
} from "@/lib/team-indexes";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
} from "@/lib/team-service";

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
          message: "Only the Team Leader can generate invitation codes.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      expiresInDays?: unknown;
    };
    const days =
      typeof body.expiresInDays === "number" &&
      body.expiresInDays >= 1 &&
      body.expiresInDays <= 90
        ? Math.round(body.expiresInDays)
        : 7;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const rawCode = generateInvitationCode();

    await db.collection("team_invitations").insertOne({
      teamId: teamDoc._id,
      codeHint: `${rawCode.slice(0, 7)}**${rawCode.slice(-2)}`,
      invitationCodeHash: hashInvitationCode(rawCode),
      expiresAt,
      createdBy: new ObjectId(auth.student.id),
      createdByName: auth.student.fullName,
      createdAt: now,
      isActive: true,
      revokedAt: null,
    });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      {
        success: true,
        invitationCode: rawCode,
        expiresAt: expiresAt.toISOString(),
        workspace,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to generate invitation code.");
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
          message: "Only the Team Leader can revoke invitation codes.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const invitationId = searchParams.get("invitationId");
    if (!invitationId || !ObjectId.isValid(invitationId)) {
      return NextResponse.json(
        { success: false, message: "Invalid invitation ID." },
        { status: 400 }
      );
    }

    await db.collection("team_invitations").updateOne(
      { _id: new ObjectId(invitationId), teamId: teamDoc._id },
      { $set: { isActive: false, revokedAt: new Date() } }
    );

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Invitation code revoked.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to revoke invitation code.");
  }
}
