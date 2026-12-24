import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { assertProjectAccess } from "@/lib/researcher-dashboard";
import {
  mapDocumentList,
  mapFileMeta,
  rIsoOrNull,
  rObjId,
  rStr,
  rStrOrNull,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type {
  CollaborationInvitationItem,
  ResearcherCollaborationTeam,
  ResearcherDirectoryItem,
} from "@/lib/researcher-types";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const memberRows = await db
      .collection("team_members")
      .find({
        $or: [
          { userId: { $in: candidates } },
          { email: auth.researcher.email.toLowerCase() },
        ],
      })
      .toArray();

    const teamOids = memberRows
      .map((m) => (m.teamId instanceof ObjectId ? m.teamId : rObjId(rStr(m.teamId))))
      .filter((id): id is ObjectId => id !== null);

    const [teamDocs, allMembers, invDocs, dirDocs, activityDocs] = await Promise.all([
      teamOids.length > 0
        ? db.collection("teams").find({ _id: { $in: teamOids } }).sort({ updatedAt: -1 }).toArray()
        : Promise.resolve([]),
      teamOids.length > 0
        ? db.collection("team_members").find({ teamId: { $in: teamOids } }).toArray()
        : Promise.resolve([]),
      db
        .collection("collaboration_invitations")
        .find({
          $or: [
            { toUserId: { $in: candidates } },
            { fromUserId: { $in: candidates } },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(40)
        .toArray(),
      db
        .collection("users")
        .find(
          {
            role: { $in: ["researcher", "faculty", "mentor"] },
            isActive: true,
            _id: { $ne: new ObjectId(auth.researcher.id) },
          },
          { projection: { fullName: 1, email: 1, institution: 1, department: 1, researchInterests: 1 } }
        )
        .limit(40)
        .toArray(),
      teamOids.length > 0
        ? db.collection("team_activities").find({ teamId: { $in: teamOids } }).sort({ createdAt: -1 }).limit(50).toArray()
        : Promise.resolve([]),
    ]);

    const teams: ResearcherCollaborationTeam[] = teamDocs.map((t) => {
      const tid = t._id.toString();
      const members = allMembers
        .filter((m) => rStrOrNull(m.teamId) === tid)
        .map((m) => ({
          id: m._id.toString(),
          userId: rStrOrNull(m.userId) ?? "",
          fullName: rStr(m.fullName) || rStr(m.email),
          email: rStr(m.email),
          institution: rStrOrNull(m.institution),
          role: rStr(m.role) || "Collaborator",
          responsibility: rStr(m.responsibility) || "Research Contribution",
          contributionsCount: typeof m.contributionsCount === "number" ? m.contributionsCount : 0,
          joinedAt: rIsoOrNull(m.joinedAt),
        }));
      const activities = activityDocs
        .filter((a) => rStrOrNull(a.teamId) === tid)
        .slice(0, 10)
        .map((a) => ({
          id: a._id.toString(),
          title: rStr(a.title),
          description: rStr(a.description),
          actorName: rStr(a.actorName) || "Member",
          createdAt: rIsoOrNull(a.createdAt) ?? new Date().toISOString(),
        }));
      return {
        id: tid,
        name: rStr(t.name) || "Research Team",
        projectId: rStrOrNull(t.projectId) ?? "",
        projectTitle: rStr(t.projectTitle) || "Linked Project",
        domain: rStr(t.researchDomain) || "General Research",
        description: rStr(t.description),
        isLeader: rStrOrNull(t.leaderId) === auth.researcher.id,
        members,
        sharedDocuments: mapDocumentList(t.sharedDocuments),
        activities,
        createdAt: rIsoOrNull(t.createdAt),
      };
    });

    const invitations: CollaborationInvitationItem[] = invDocs.map((inv) => ({
      id: inv._id.toString(),
      teamId: rStrOrNull(inv.teamId) ?? "",
      teamName: rStr(inv.teamName),
      projectId: rStrOrNull(inv.projectId) ?? "",
      projectTitle: rStr(inv.projectTitle),
      fromUserName: rStr(inv.fromUserName),
      toUserId: rStrOrNull(inv.toUserId) ?? "",
      toUserName: rStr(inv.toUserName),
      type: inv.type === "request" ? "request" : "invite",
      message: rStr(inv.message),
      status:
        inv.status === "accepted" || inv.status === "rejected"
          ? inv.status
          : "pending",
      createdAt: rIsoOrNull(inv.createdAt) ?? new Date().toISOString(),
    }));

    const directory: ResearcherDirectoryItem[] = dirDocs
      .map((u) => ({
        id: u._id.toString(),
        fullName: rStr(u.fullName) || rStr(u.email),
        email: rStr(u.email),
        institution: rStrOrNull(u.institution),
        department: rStrOrNull(u.department),
        researchInterests: Array.isArray(u.researchInterests)
          ? u.researchInterests.filter((x): x is string => typeof x === "string")
          : [],
      }))
      .filter((u) => {
        if (!search) return true;
        return (
          u.fullName.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          (u.institution ?? "").toLowerCase().includes(search)
        );
      });

    return NextResponse.json({
      success: true,
      teams,
      invitations,
      directory,
    });
  } catch (error) {
    console.error("Researcher collaborations GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load collaborations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const action = rStr(body?.action);
    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();
    const myOid = new ObjectId(auth.researcher.id);

    if (action === "create_team") {
      const name = rStr(body?.name);
      const projectId = rStr(body?.projectId);
      const description = rStr(body?.description);

      if (name.length < 3 || !projectId) {
        return NextResponse.json(
          { success: false, message: "Provide a team name and authorized project." },
          { status: 400 }
        );
      }

      const access = await assertProjectAccess(db, projectId, auth.researcher.id);
      if (!access) {
        return NextResponse.json(
          { success: false, message: "You do not have permission for this project." },
          { status: 403 }
        );
      }

      const teamRes = await db.collection("teams").insertOne({
        name,
        projectId,
        projectTitle: rStr(access.project.title),
        researchDomain: rStr(access.project.domain) || "General Research",
        status: "Active",
        leaderId: myOid,
        leaderName: auth.researcher.fullName,
        description,
        sharedDocuments: [],
        startDate: now,
        createdAt: now,
        updatedAt: now,
      });

      await db.collection("team_members").insertOne({
        teamId: teamRes.insertedId,
        userId: myOid,
        email: auth.researcher.email.toLowerCase(),
        fullName: auth.researcher.fullName,
        institution: auth.researcher.institution ?? "",
        role: "Team Leader",
        responsibility: "Principal Investigator",
        contributionsCount: 0,
        status: "active",
        joinedAt: now,
        createdAt: now,
      });

      await db.collection("team_activities").insertOne({
        teamId: teamRes.insertedId,
        type: "member_joined",
        title: "Research team created",
        description: `${auth.researcher.fullName} formed team "${name}".`,
        actorUserId: myOid,
        actorName: auth.researcher.fullName,
        createdAt: now,
      });

      return NextResponse.json({ success: true, message: "Research team created.", teamId: teamRes.insertedId.toString() }, { status: 201 });
    }

    if (action === "invite") {
      const teamOid = rObjId(rStr(body?.teamId));
      const toUserOid = rObjId(rStr(body?.toUserId));
      const message = rStr(body?.message);
      if (!teamOid || !toUserOid) {
        return NextResponse.json({ success: false, message: "Select a valid team and researcher." }, { status: 400 });
      }

      const membership = await db.collection("team_members").findOne({
        teamId: teamOid,
        userId: myOid,
      });
      if (!membership) {
        return NextResponse.json({ success: false, message: "Only team members can send invitations." }, { status: 403 });
      }

      const [teamDoc, targetUser] = await Promise.all([
        db.collection("teams").findOne({ _id: teamOid }),
        db.collection("users").findOne({ _id: toUserOid }, { projection: { fullName: 1, email: 1 } }),
      ]);
      if (!teamDoc || !targetUser) {
        return NextResponse.json({ success: false, message: "Team or user not found." }, { status: 404 });
      }

      const dup = await db.collection("collaboration_invitations").findOne({
        teamId: teamOid,
        toUserId: toUserOid,
        status: "pending",
      });
      if (dup) {
        return NextResponse.json({ success: false, message: "An invitation is already pending." }, { status: 409 });
      }

      await db.collection("collaboration_invitations").insertOne({
        teamId: teamOid,
        teamName: rStr(teamDoc.name),
        projectId: rStr(teamDoc.projectId),
        projectTitle: rStr(teamDoc.projectTitle),
        fromUserId: myOid,
        fromUserName: auth.researcher.fullName,
        toUserId: toUserOid,
        toUserName: rStr(targetUser.fullName) || rStr(targetUser.email),
        type: body?.type === "request" ? "request" : "invite",
        message,
        status: "pending",
        createdAt: now,
      });

      await db.collection("notifications").insertOne({
        userId: toUserOid,
        researcherId: toUserOid,
        title: "Collaboration invitation received",
        message: `${auth.researcher.fullName} invited you to join "${rStr(teamDoc.name)}".`,
        category: "collaboration",
        read: false,
        href: "/researcher/collaborations",
        createdAt: now,
      });

      return NextResponse.json({ success: true, message: "Collaboration invitation sent." }, { status: 201 });
    }

    if (action === "update_member") {
      const memberOid = rObjId(rStr(body?.memberId));
      const responsibility = rStr(body?.responsibility);
      const incrementContribution = body?.incrementContribution === true;
      if (!memberOid) {
        return NextResponse.json({ success: false, message: "Invalid member ID." }, { status: 400 });
      }

      const targetMember = await db.collection("team_members").findOne({ _id: memberOid });
      if (!targetMember) {
        return NextResponse.json({ success: false, message: "Member not found." }, { status: 404 });
      }

      const teamDoc = await db.collection("teams").findOne({ _id: targetMember.teamId });
      if (!teamDoc || rStrOrNull(teamDoc.leaderId) !== auth.researcher.id) {
        return NextResponse.json({ success: false, message: "Only the team leader can update responsibilities." }, { status: 403 });
      }

      const updateOp: Record<string, unknown> = {};
      if (responsibility) updateOp.$set = { responsibility };
      if (incrementContribution) updateOp.$inc = { contributionsCount: 1 };

      await db.collection("team_members").updateOne({ _id: memberOid }, updateOp);
      return NextResponse.json({ success: true, message: "Member updated." });
    }

    if (action === "share_document") {
      const teamOid = rObjId(rStr(body?.teamId));
      const docMeta = mapFileMeta(body?.file);
      if (!teamOid || !docMeta) {
        return NextResponse.json({ success: false, message: "Valid team and document required." }, { status: 400 });
      }
      const member = await db.collection("team_members").findOne({ teamId: teamOid, userId: myOid });
      if (!member) {
        return NextResponse.json({ success: false, message: "Not a member of this team." }, { status: 403 });
      }

      await db.collection("teams").updateOne(
        { _id: teamOid },
        { $push: { sharedDocuments: docMeta }, $set: { updatedAt: now } } as never
      );
      await db.collection("team_activities").insertOne({
        teamId: teamOid,
        type: "document_uploaded",
        title: "Document shared",
        description: `${auth.researcher.fullName} shared "${docMeta.fileName}".`,
        actorUserId: myOid,
        actorName: auth.researcher.fullName,
        createdAt: now,
      });

      return NextResponse.json({ success: true, message: "Document shared with team." });
    }

    return NextResponse.json({ success: false, message: "Unsupported collaboration action." }, { status: 400 });
  } catch (error) {
    console.error("Researcher collaborations POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to process collaboration request." }, { status: 500 });
  }
}
