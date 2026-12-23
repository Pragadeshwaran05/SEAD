import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  ensureTeamIndexes,
  hashInvitationCode,
  runWithTransaction,
} from "@/lib/team-indexes";
import {
  findTeamPreviewByQuery,
  getSelectedTeamWorkspace,
  getStudentTeamsList,
} from "@/lib/team-service";

export async function GET(request: Request) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query") ?? "";
    if (!query.trim()) {
      return NextResponse.json(
        { success: false, message: "Enter a Team ID to search." },
        { status: 400 }
      );
    }

    const preview = await findTeamPreviewByQuery(query, auth.student);
    if (!preview) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No eligible team found for that Team ID, or the team is private.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, preview });
  } catch (error) {
    return handleTeamError(error, "Unable to look up team.");
  }
}

export async function POST(request: Request) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      mode?: unknown;
      teamQuery?: unknown;
      invitationCode?: unknown;
      message?: unknown;
    };

    const mode = body.mode === "invitation" ? "invitation" : "teamId";
    const client = await clientPromise;
    const db = client.db("sead");
    await ensureTeamIndexes(db);

    const studentObjId = new ObjectId(auth.student.id);
    const emailLower = auth.student.email.toLowerCase();
    const now = new Date();

    if (mode === "invitation") {
      const code =
        typeof body.invitationCode === "string"
          ? body.invitationCode.trim().toUpperCase()
          : "";
      if (!code || code.length < 6) {
        return NextResponse.json(
          { success: false, message: "Enter a valid invitation code." },
          { status: 400 }
        );
      }

      const codeHash = hashInvitationCode(code);
      const inviteDoc = await db.collection("team_invitations").findOne({
        invitationCodeHash: codeHash,
        isActive: true,
      });

      if (!inviteDoc) {
        return NextResponse.json(
          { success: false, message: "Invalid or revoked invitation code." },
          { status: 404 }
        );
      }

      if (
        inviteDoc.expiresAt instanceof Date &&
        inviteDoc.expiresAt.getTime() <= now.getTime()
      ) {
        return NextResponse.json(
          { success: false, message: "This invitation code has expired." },
          { status: 400 }
        );
      }

      const teamObjId = inviteDoc.teamId as ObjectId;
      const teamDoc = await db.collection("teams").findOne({ _id: teamObjId });
      if (!teamDoc) {
        return NextResponse.json(
          { success: false, message: "Associated team no longer exists." },
          { status: 404 }
        );
      }

      if (teamDoc.status !== "Active") {
        return NextResponse.json(
          {
            success: false,
            message: `This team is currently ${teamDoc.status} and not accepting new members.`,
          },
          { status: 400 }
        );
      }

      const existingMember = await db.collection("team_members").findOne({
        teamId: teamObjId,
        $or: [{ userId: studentObjId }, { email: emailLower }],
      });
      if (existingMember) {
        return NextResponse.json(
          {
            success: false,
            message: "You are already a member of this team.",
          },
          { status: 409 }
        );
      }

      const memberCount = await db
        .collection("team_members")
        .countDocuments({ teamId: teamObjId });
      const maxMembers =
        typeof teamDoc.maxMembers === "number" ? teamDoc.maxMembers : 6;
      if (memberCount >= maxMembers) {
        return NextResponse.json(
          {
            success: false,
            message: "This team has reached its maximum member limit.",
          },
          { status: 400 }
        );
      }

      await runWithTransaction(client, async (session) => {
        const txOpts = session ? { session } : {};
        await db.collection("team_members").insertOne(
          {
            teamId: teamObjId,
            userId: studentObjId,
            email: emailLower,
            fullName: auth.student.fullName,
            institution: auth.student.institution ?? "SEAD Student",
            department: "Research",
            skills: [],
            role: "Research Member",
            status: "active",
            joinedAt: now,
            createdAt: now,
          },
          txOpts
        );

        await db.collection("team_join_requests").updateMany(
          { teamId: teamObjId, userId: studentObjId, status: "pending" },
          {
            $set: {
              status: "approved",
              reviewedAt: now,
              reviewedBy: inviteDoc.createdBy ?? studentObjId,
            },
          },
          txOpts
        );

        await db.collection("team_activities").insertOne(
          {
            teamId: teamObjId,
            type: "member_joined",
            title: "Member joined via invitation",
            description: `${auth.student.fullName} joined the team using an invitation code`,
            actorUserId: studentObjId,
            actorName: auth.student.fullName,
            createdAt: now,
          },
          txOpts
        );

        if (teamDoc.leaderId instanceof ObjectId) {
          await db.collection("notifications").insertOne(
            {
              studentId: teamDoc.leaderId,
              userId: teamDoc.leaderId,
              title: "New teammate joined",
              message: `${auth.student.fullName} joined "${teamDoc.name}" via invitation.`,
              read: false,
              href: "/student/team-collaboration",
              createdAt: now,
            },
            txOpts
          );
        }
      });

      const [teams, workspace] = await Promise.all([
        getStudentTeamsList(db, auth.student),
        getSelectedTeamWorkspace(teamObjId.toString(), auth.student),
      ]);

      return NextResponse.json(
        {
          success: true,
          joined: true,
          message: `You joined ${teamDoc.name}!`,
          teams,
          workspace,
        },
        { status: 201 }
      );
    }

    // Mode: "teamId" (Request to Join)
    const teamQuery =
      typeof body.teamQuery === "string" ? body.teamQuery.trim() : "";
    const requestMessage =
      typeof body.message === "string" ? body.message.trim().slice(0, 400) : "";

    if (!teamQuery) {
      return NextResponse.json(
        { success: false, message: "Team ID is required." },
        { status: 400 }
      );
    }

    const filters: Record<string, unknown>[] = [
      { teamCode: teamQuery.toUpperCase() },
    ];
    if (ObjectId.isValid(teamQuery)) {
      filters.push({ _id: new ObjectId(teamQuery) });
    }

    const teamDoc = await db.collection("teams").findOne({ $or: filters });
    if (!teamDoc) {
      return NextResponse.json(
        { success: false, message: "Team not found." },
        { status: 404 }
      );
    }

    const teamObjId = teamDoc._id as ObjectId;
    if (teamDoc.status !== "Active") {
      return NextResponse.json(
        {
          success: false,
          message: `Team is ${teamDoc.status} and not accepting join requests.`,
        },
        { status: 400 }
      );
    }

    if (teamDoc.joinRequestsEnabled === false) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This team requires an invitation code from the Team Leader.",
        },
        { status: 403 }
      );
    }

    const existingMember = await db.collection("team_members").findOne({
      teamId: teamObjId,
      $or: [{ userId: studentObjId }, { email: emailLower }],
    });
    if (existingMember) {
      return NextResponse.json(
        { success: false, message: "You are already a member of this team." },
        { status: 409 }
      );
    }

    const memberCount = await db
      .collection("team_members")
      .countDocuments({ teamId: teamObjId });
    const maxMembers =
      typeof teamDoc.maxMembers === "number" ? teamDoc.maxMembers : 6;
    if (memberCount >= maxMembers) {
      return NextResponse.json(
        {
          success: false,
          message: "This team is currently full.",
        },
        { status: 400 }
      );
    }

    const existingPending = await db.collection("team_join_requests").findOne({
      teamId: teamObjId,
      userId: studentObjId,
      status: "pending",
    });
    if (existingPending) {
      return NextResponse.json(
        {
          success: false,
          message: "You already have a pending join request for this team.",
        },
        { status: 409 }
      );
    }

    await db.collection("team_join_requests").insertOne({
      teamId: teamObjId,
      userId: studentObjId,
      userName: auth.student.fullName,
      userEmail: emailLower,
      institution: auth.student.institution ?? "SEAD Student",
      message: requestMessage,
      status: "pending",
      requestedAt: now,
      reviewedAt: null,
      reviewedBy: null,
    });

    if (teamDoc.leaderId instanceof ObjectId) {
      await db.collection("notifications").insertOne({
        studentId: teamDoc.leaderId,
        userId: teamDoc.leaderId,
        title: "New team join request",
        message: `${auth.student.fullName} requested to join "${teamDoc.name}".`,
        read: false,
        href: "/student/team-collaboration",
        createdAt: now,
      });
    }

    return NextResponse.json(
      {
        success: true,
        joined: false,
        pendingApproval: true,
        message: "Join request submitted to the Team Leader for approval.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to process join team request.");
  }
}
