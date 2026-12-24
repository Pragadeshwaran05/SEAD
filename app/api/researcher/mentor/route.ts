import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  mapFileMeta,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  researcherProjectAccessFilter,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type { MentorCommunicationData } from "@/lib/researcher-types";

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const [projectDocs, assignDocs, msgDocs, meetingDocs] = await Promise.all([
      db.collection("projects").find(researcherProjectAccessFilter(auth.researcher.id), { projection: { title: 1, mentorId: 1, mentorName: 1 } }).toArray(),
      db.collection("mentor_assignments").find({
        $or: [{ studentId: { $in: candidates } }, { researcherId: { $in: candidates } }],
      }).sort({ createdAt: -1 }).limit(5).toArray(),
      db.collection("mentor_messages").find({ researcherId: { $in: candidates } }).sort({ createdAt: 1 }).limit(100).toArray(),
      db.collection("mentor_meetings").find({ researcherId: { $in: candidates } }).sort({ date: 1 }).limit(30).toArray(),
    ]);

    let assignedMentor: MentorCommunicationData["assignedMentor"] = null;
    const latestAssign = assignDocs[0];
    const mentorIdStr =
      rStrOrNull(latestAssign?.mentorId) ??
      rStrOrNull(projectDocs.find((p) => rStrOrNull(p.mentorId))?.mentorId);

    if (mentorIdStr && ObjectId.isValid(mentorIdStr)) {
      const mUser = await db.collection("users").findOne(
        { _id: new ObjectId(mentorIdStr) },
        { projection: { fullName: 1, email: 1, institution: 1, specialization: 1 } }
      );
      if (mUser) {
        assignedMentor = {
          id: mUser._id.toString(),
          fullName: rStr(mUser.fullName) || rStr(mUser.email),
          email: rStr(mUser.email),
          institution: rStrOrNull(mUser.institution),
          specialization: rStrOrNull(mUser.specialization),
          projectTitle: rStrOrNull(latestAssign?.projectTitle) ?? rStrOrNull(projectDocs[0]?.title),
        };
      }
    }

    const data: MentorCommunicationData = {
      assignedMentor,
      messages: msgDocs.map((m) => ({
        id: m._id.toString(),
        senderId: rStrOrNull(m.senderId) ?? "",
        senderName: rStr(m.senderName) || "User",
        senderRole: rStr(m.senderRole) || "researcher",
        content: rStr(m.content),
        attachment: mapFileMeta(m.attachment),
        createdAt: rIsoOrNull(m.createdAt) ?? new Date().toISOString(),
      })),
      meetings: meetingDocs.map((mt) => ({
        id: mt._id.toString(),
        title: rStr(mt.title) || "Research Discussion",
        agenda: rStr(mt.agenda),
        date: rStr(mt.date),
        time: rStr(mt.time) || "10:00",
        mode: mt.mode === "In Person" ? "In Person" : "Online",
        meetingLink: rStrOrNull(mt.meetingLink),
        status: rStr(mt.status) || "Scheduled",
        createdAt: rIsoOrNull(mt.createdAt) ?? new Date().toISOString(),
      })),
      projects: projectDocs.map((p) => ({
        id: p._id.toString(),
        title: rStr(p.title) || "Research Project",
      })),
    };

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Researcher mentor GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load mentor workspace." }, { status: 500 });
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
    const myOid = new ObjectId(auth.researcher.id);
    const now = new Date();

    if (action === "message") {
      const content = rStr(body?.content);
      const attachment = mapFileMeta(body?.attachment);
      if (!content && !attachment) {
        return NextResponse.json({ success: false, message: "Enter a message or attach a document." }, { status: 400 });
      }

      await db.collection("mentor_messages").insertOne({
        researcherId: myOid,
        projectId: rStrOrNull(body?.projectId),
        senderId: myOid,
        senderName: auth.researcher.fullName,
        senderRole: "researcher",
        content,
        attachment,
        createdAt: now,
      });

      return NextResponse.json({ success: true, message: "Message sent." }, { status: 201 });
    }

    if (action === "schedule_meeting") {
      const title = rStr(body?.title);
      const date = rStr(body?.date);
      const time = rStr(body?.time) || "10:00";
      const agenda = rStr(body?.agenda);
      const mode = body?.mode === "In Person" ? "In Person" : "Online";
      const meetingLink = rStrOrNull(body?.meetingLink);

      if (!title || !date) {
        return NextResponse.json({ success: false, message: "Meeting title and date are required." }, { status: 400 });
      }

      await db.collection("mentor_meetings").insertOne({
        researcherId: myOid,
        projectId: rStrOrNull(body?.projectId),
        title,
        agenda,
        date,
        time,
        mode,
        meetingLink,
        status: "Scheduled",
        createdAt: now,
      });

      await db.collection("notifications").insertOne({
        userId: myOid,
        researcherId: myOid,
        title: "Research discussion scheduled",
        message: `"${title}" scheduled for ${date} at ${time}.`,
        category: "mentor",
        read: false,
        href: "/researcher/mentor",
        createdAt: now,
      });

      return NextResponse.json({ success: true, message: "Meeting scheduled." }, { status: 201 });
    }

    return NextResponse.json({ success: false, message: "Unsupported action." }, { status: 400 });
  } catch (error) {
    console.error("Researcher mentor POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to process request." }, { status: 500 });
  }
}
