import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import { runWithTransaction } from "@/lib/team-indexes";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
} from "@/lib/team-service";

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
          message: "Only the Team Leader can review join requests.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      requestId?: unknown;
      decision?: unknown;
    };

    if (
      typeof body.requestId !== "string" ||
      !ObjectId.isValid(body.requestId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid join request ID." },
        { status: 400 }
      );
    }

    const decision =
      body.decision === "approve"
        ? "approve"
        : body.decision === "reject"
        ? "reject"
        : null;
    if (!decision) {
      return NextResponse.json(
        { success: false, message: "Decision must be approve or reject." },
        { status: 400 }
      );
    }

    const reqObjId = new ObjectId(body.requestId);
    const joinReq = await db.collection("team_join_requests").findOne({
      _id: reqObjId,
      teamId: teamDoc._id,
      status: "pending",
    });

    if (!joinReq) {
      return NextResponse.json(
        { success: false, message: "Pending join request not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const reviewerObjId = new ObjectId(auth.student.id);
    const requesterObjId = joinReq.userId as ObjectId;
    const requesterEmail = String(joinReq.userEmail ?? "").toLowerCase();

    if (decision === "reject") {
      await db.collection("team_join_requests").updateOne(
        { _id: reqObjId },
        {
          $set: {
            status: "rejected",
            reviewedAt: now,
            reviewedBy: reviewerObjId,
          },
        }
      );

      await db.collection("notifications").insertOne({
        studentId: requesterObjId,
        userId: requesterObjId,
        title: "Team join request declined",
        message: `Your request to join "${teamDoc.name}" was declined.`,
        read: false,
        href: "/student/team-collaboration",
        createdAt: now,
      });

      const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
      return NextResponse.json({
        success: true,
        message: "Join request rejected.",
        workspace,
      });
    }

    // Approve inside transaction: check capacity & duplicate membership
    const memberCount = await db
      .collection("team_members")
      .countDocuments({ teamId: teamDoc._id });
    const maxMembers =
      typeof teamDoc.maxMembers === "number" ? teamDoc.maxMembers : 6;
    if (memberCount >= maxMembers) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Team has reached maximum member capacity. Increase Max Members in Team Settings first.",
        },
        { status: 400 }
      );
    }

    const alreadyMember = await db.collection("team_members").findOne({
      teamId: teamDoc._id,
      $or: [{ userId: requesterObjId }, { email: requesterEmail }],
    });
    if (alreadyMember) {
      await db.collection("team_join_requests").updateOne(
        { _id: reqObjId },
        {
          $set: {
            status: "approved",
            reviewedAt: now,
            reviewedBy: reviewerObjId,
          },
        }
      );
      const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
      return NextResponse.json({
        success: true,
        message: "Student is already a member.",
        workspace,
      });
    }

    const client = await clientPromise;
    await runWithTransaction(client, async (session) => {
      const txOpts = session ? { session } : {};
      await db.collection("team_join_requests").updateOne(
        { _id: reqObjId },
        {
          $set: {
            status: "approved",
            reviewedAt: now,
            reviewedBy: reviewerObjId,
          },
        },
        txOpts
      );

      await db.collection("team_members").insertOne(
        {
          teamId: teamDoc._id,
          userId: requesterObjId,
          email: requesterEmail,
          fullName: String(joinReq.userName ?? requesterEmail),
          institution: String(joinReq.institution ?? "SEAD Student"),
          department: "Research",
          skills: [],
          role: "Research Member",
          status: "active",
          joinedAt: now,
          createdAt: now,
        },
        txOpts
      );

      await db.collection("team_activities").insertOne(
        {
          teamId: teamDoc._id,
          type: "member_joined",
          title: "Join request approved",
          description: `${auth.student.fullName} approved ${joinReq.userName} to join the team`,
          actorUserId: reviewerObjId,
          actorName: auth.student.fullName,
          createdAt: now,
        },
        txOpts
      );

      await db.collection("notifications").insertOne(
        {
          studentId: requesterObjId,
          userId: requesterObjId,
          title: "Team join request approved",
          message: `You have been added to "${teamDoc.name}"!`,
          read: false,
          href: "/student/team-collaboration",
          createdAt: now,
        },
        txOpts
      );
    });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: `${joinReq.userName} approved and added to the team.`,
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to review join request.");
  }
}
