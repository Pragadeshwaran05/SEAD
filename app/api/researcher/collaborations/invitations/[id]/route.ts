import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { rObjId, rStr, rStrOrNull } from "@/lib/researcher-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const invOid = rObjId(id);
    if (!invOid) {
      return NextResponse.json({ success: false, message: "Invalid invitation ID." }, { status: 400 });
    }

    const body = (await request.json().catch(() => null)) as { decision?: string } | null;
    const decision = body?.decision === "accept" ? "accepted" : body?.decision === "reject" ? "rejected" : null;
    if (!decision) {
      return NextResponse.json({ success: false, message: "Specify accept or reject." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const inv = await db.collection("collaboration_invitations").findOne({ _id: invOid });
    if (!inv) {
      return NextResponse.json({ success: false, message: "Invitation not found." }, { status: 404 });
    }

    if (rStrOrNull(inv.toUserId) !== auth.researcher.id) {
      return NextResponse.json({ success: false, message: "Not authorized to respond to this invitation." }, { status: 403 });
    }

    if (inv.status !== "pending") {
      return NextResponse.json({ success: false, message: "Invitation was already processed." }, { status: 400 });
    }

    const now = new Date();
    const myOid = new ObjectId(auth.researcher.id);

    await db.collection("collaboration_invitations").updateOne(
      { _id: invOid },
      { $set: { status: decision, respondedAt: now } }
    );

    if (decision === "accepted") {
      const teamOid = inv.teamId instanceof ObjectId ? inv.teamId : rObjId(rStr(inv.teamId));
      if (teamOid) {
        const exists = await db.collection("team_members").findOne({ teamId: teamOid, userId: myOid });
        if (!exists) {
          await db.collection("team_members").insertOne({
            teamId: teamOid,
            userId: myOid,
            email: auth.researcher.email.toLowerCase(),
            fullName: auth.researcher.fullName,
            institution: auth.researcher.institution ?? "",
            role: "Collaborator",
            responsibility: "Research Contributor",
            contributionsCount: 0,
            status: "active",
            joinedAt: now,
            createdAt: now,
          });
        }
        const projectOid = rObjId(rStr(inv.projectId));
        if (projectOid) {
          await db.collection("projects").updateOne(
            { _id: projectOid },
            { $addToSet: { memberIds: myOid } }
          );
        }
        await db.collection("team_activities").insertOne({
          teamId: teamOid,
          type: "member_joined",
          title: "Collaborator joined",
          description: `${auth.researcher.fullName} accepted the invitation.`,
          actorUserId: myOid,
          actorName: auth.researcher.fullName,
          createdAt: now,
        });
      }
    }

    const fromOid = inv.fromUserId instanceof ObjectId ? inv.fromUserId : rObjId(rStr(inv.fromUserId));
    if (fromOid) {
      await db.collection("notifications").insertOne({
        userId: fromOid,
        researcherId: fromOid,
        title: `Collaboration invitation ${decision}`,
        message: `${auth.researcher.fullName} ${decision} your invitation to "${rStr(inv.teamName)}".`,
        category: "collaboration",
        read: false,
        href: "/researcher/collaborations",
        createdAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Invitation ${decision}.`,
    });
  } catch (error) {
    console.error("Collaboration invitation decision error:", error);
    return NextResponse.json({ success: false, message: "Unable to process invitation." }, { status: 500 });
  }
}
