import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  ensureTeamIndexes,
  generateInvitationCode,
  generateTeamCode,
  hashInvitationCode,
  runWithTransaction,
} from "@/lib/team-indexes";
import {
  getInitialTeamCollaborationData,
  getSelectedTeamWorkspace,
  getStudentTeamsList,
} from "@/lib/team-service";
import {
  TEAM_STATUSES,
  TEAM_VISIBILITIES,
  type TeamStatus,
  type TeamVisibility,
} from "@/lib/team-types";

export async function GET(request: Request) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get("teamId");
    const data = await getInitialTeamCollaborationData(auth.student, teamId);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleTeamError(error, "Unable to load teams.");
  }
}

export async function POST(request: Request) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      name?: unknown;
      linkedProjectId?: unknown;
      projectTitle?: unknown;
      researchDomain?: unknown;
      description?: unknown;
      objectives?: unknown;
      maxMembers?: unknown;
      visibility?: unknown;
      joinRequestsEnabled?: unknown;
      status?: unknown;
      department?: unknown;
      skills?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const linkedProjectIdRaw =
      typeof body.linkedProjectId === "string"
        ? body.linkedProjectId.trim()
        : "";
    let projectTitle =
      typeof body.projectTitle === "string" ? body.projectTitle.trim() : "";
    let researchDomain =
      typeof body.researchDomain === "string" ? body.researchDomain.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const objectives =
      typeof body.objectives === "string" ? body.objectives.trim() : "";
    const department =
      typeof body.department === "string" && body.department.trim()
        ? body.department.trim()
        : "Research & Engineering";
    const skills = Array.isArray(body.skills)
      ? body.skills
          .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s) => s.trim())
      : typeof body.skills === "string"
      ? body.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (!name || name.length < 3 || name.length > 80) {
      return NextResponse.json(
        { success: false, message: "Team name must be 3–80 characters." },
        { status: 400 }
      );
    }

    if (!description || description.length < 10 || description.length > 600) {
      return NextResponse.json(
        {
          success: false,
          message: "Team description is required (10–600 characters).",
        },
        { status: 400 }
      );
    }

    const rawMax =
      typeof body.maxMembers === "number" ? Math.round(body.maxMembers) : 6;
    if (!Number.isFinite(rawMax) || rawMax < 2 || rawMax > 15) {
      return NextResponse.json(
        {
          success: false,
          message: "Maximum team members must be between 2 and 15.",
        },
        { status: 400 }
      );
    }

    const visRaw =
      typeof body.visibility === "string" ? body.visibility : "Invitation Only";
    const visibility: TeamVisibility = (
      TEAM_VISIBILITIES as readonly string[]
    ).includes(visRaw)
      ? (visRaw as TeamVisibility)
      : "Invitation Only";

    const joinRequestsEnabled = body.joinRequestsEnabled !== false;

    const client = await clientPromise;
    const db = client.db("sead");
    await ensureTeamIndexes(db);

    const studentObjId = new ObjectId(auth.student.id);
    const candidates = [studentObjId, auth.student.id];

    let resolvedProjectId: ObjectId | null = null;
    if (linkedProjectIdRaw) {
      if (!ObjectId.isValid(linkedProjectIdRaw)) {
        return NextResponse.json(
          { success: false, message: "Invalid research project selection." },
          { status: 400 }
        );
      }

      const targetObjId = new ObjectId(linkedProjectIdRaw);
      const [projDoc, subDoc] = await Promise.all([
        db.collection("projects").findOne({
          _id: targetObjId,
          $or: [
            { studentId: { $in: candidates } },
            { userId: { $in: candidates } },
            { ownerId: { $in: candidates } },
            { memberIds: { $in: candidates } },
          ],
        }),
        db.collection("research_submissions").findOne({
          _id: targetObjId,
          studentId: { $in: candidates },
        }),
      ]);

      if (!projDoc && !subDoc) {
        return NextResponse.json(
          {
            success: false,
            message:
              "You do not have permission to link the selected research project.",
          },
          { status: 403 }
        );
      }

      if (projDoc) {
        resolvedProjectId = projDoc._id;
        projectTitle =
          typeof projDoc.title === "string" && projDoc.title.trim()
            ? projDoc.title.trim()
            : projectTitle;
        researchDomain =
          typeof projDoc.domain === "string" && projDoc.domain.trim()
            ? projDoc.domain.trim()
            : typeof projDoc.researchDomain === "string"
            ? projDoc.researchDomain.trim()
            : researchDomain;
      } else if (subDoc) {
        resolvedProjectId = subDoc._id;
        projectTitle =
          typeof subDoc.projectTitle === "string" && subDoc.projectTitle.trim()
            ? subDoc.projectTitle.trim()
            : projectTitle;
        researchDomain =
          typeof subDoc.researchDomain === "string" &&
          subDoc.researchDomain.trim()
            ? subDoc.researchDomain.trim()
            : researchDomain;
      }
    }

    if (!projectTitle || projectTitle.length < 3) {
      return NextResponse.json(
        {
          success: false,
          message: "Select an existing project or enter a project title.",
        },
        { status: 400 }
      );
    }

    if (!researchDomain) {
      return NextResponse.json(
        { success: false, message: "Please specify a research domain." },
        { status: 400 }
      );
    }

    const duplicate = await db.collection("teams").findOne({
      leaderId: studentObjId,
      name: {
        $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { success: false, message: "You already lead a team with this name." },
        { status: 409 }
      );
    }

    const statusRaw = typeof body.status === "string" ? body.status : "Active";
    const status: TeamStatus = (TEAM_STATUSES as readonly string[]).includes(
      statusRaw
    )
      ? (statusRaw as TeamStatus)
      : "Active";

    const now = new Date();
    const teamCode = generateTeamCode();
    const shouldIssueInvite = visibility === "Invitation Only";
    const rawInviteCode = shouldIssueInvite ? generateInvitationCode() : null;

    const createdTeamId = await runWithTransaction(client, async (session) => {
      const txOpts = session ? { session } : {};
      const teamInsert = await db.collection("teams").insertOne(
        {
          teamCode,
          name,
          teamName: name,
          projectId: resolvedProjectId,
          researchProjectId: resolvedProjectId,
          projectTitle,
          researchDomain,
          status,
          leaderId: studentObjId,
          teamLeaderId: studentObjId,
          leaderName: auth.student.fullName,
          description,
          teamDescription: description,
          objectives: objectives.slice(0, 600),
          maxMembers: rawMax,
          visibility,
          joinRequestsEnabled,
          startDate: now,
          createdAt: now,
          updatedAt: now,
        },
        txOpts
      );

      const teamObjId = teamInsert.insertedId;

      await db.collection("team_members").insertOne(
        {
          teamId: teamObjId,
          userId: studentObjId,
          email: auth.student.email.toLowerCase(),
          fullName: auth.student.fullName,
          institution: auth.student.institution ?? "SEAD Student",
          department,
          skills,
          role: "Team Leader",
          status: "active",
          joinedAt: now,
          createdAt: now,
        },
        txOpts
      );

      if (rawInviteCode) {
        const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        await db.collection("team_invitations").insertOne(
          {
            teamId: teamObjId,
            codeHint: `${rawInviteCode.slice(0, 7)}**${rawInviteCode.slice(-2)}`,
            invitationCodeHash: hashInvitationCode(rawInviteCode),
            expiresAt,
            createdBy: studentObjId,
            createdByName: auth.student.fullName,
            createdAt: now,
            isActive: true,
            revokedAt: null,
          },
          txOpts
        );
      }

      await db.collection("team_activities").insertOne(
        {
          teamId: teamObjId,
          type: "member_joined",
          title: "Team created",
          description: `${auth.student.fullName} created team "${name}" (${teamCode})`,
          actorUserId: studentObjId,
          actorName: auth.student.fullName,
          createdAt: now,
        },
        txOpts
      );

      return teamObjId;
    });

    const [teams, workspace] = await Promise.all([
      getStudentTeamsList(db, auth.student),
      getSelectedTeamWorkspace(createdTeamId.toString(), auth.student),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Team created successfully.",
        teamCode,
        invitationCode: rawInviteCode,
        teams,
        workspace,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to create team.");
  }
}
