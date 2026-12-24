import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { mapFileMeta, rObjId, rStr, rStrOrNull, userIdCandidates } from "@/lib/researcher-utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const subOid = rObjId(id);
    if (!subOid) {
      return NextResponse.json({ success: false, message: "Invalid submission ID." }, { status: 400 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const notes = rStr(body?.notes) || "Revised manuscript resubmitted.";
    const revisedFile = mapFileMeta(body?.file);

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const sub = await db.collection("research_submissions").findOne({
      _id: subOid,
      $or: [
        { researcherId: { $in: candidates } },
        { authorId: { $in: candidates } },
        { studentId: { $in: candidates } },
      ],
    });
    if (!sub) {
      return NextResponse.json({ success: false, message: "Submission not found or access denied." }, { status: 404 });
    }

    const statusLower = rStr(sub.status).toLowerCase();
    if (!statusLower.includes("revision")) {
      return NextResponse.json(
        { success: false, message: "Only submissions marked Revision Required can be resubmitted." },
        { status: 400 }
      );
    }

    const now = new Date();
    const nextRevisionCount = (typeof sub.revisionCount === "number" ? sub.revisionCount : 0) + 1;

    await db.collection("research_submissions").updateOne(
      { _id: subOid },
      {
        $set: {
          status: "Resubmitted",
          revisionCount: nextRevisionCount,
          ...(revisedFile ? { fileId: revisedFile.fileId, fileName: revisedFile.fileName } : {}),
          updatedAt: now,
        },
        $push: {
          history: {
            status: "Resubmitted",
            note: notes,
            actorName: auth.researcher.fullName,
            actorRole: "researcher",
            timestamp: now.toISOString(),
          },
        },
      } as never
    );

    const paperId = rStrOrNull(sub.paperId);
    if (paperId && ObjectId.isValid(paperId)) {
      const pOid = new ObjectId(paperId);
      const paperSet: Record<string, unknown> = { status: "Resubmitted", updatedAt: now };
      if (revisedFile) {
        paperSet.latestFile = revisedFile;
        paperSet.fileId = revisedFile.fileId;
        paperSet.fileName = revisedFile.fileName;
      }
      await db.collection("papers").updateOne({ _id: pOid }, { $set: paperSet });
    }

    await db.collection("notifications").insertOne({
      audience: "admin",
      title: "Revised submission resubmitted",
      message: `${auth.researcher.fullName} resubmitted "${rStr(sub.projectTitle) || rStr(sub.title)}".`,
      category: "submission",
      read: false,
      href: `/admin/submissions/${id}?source=research_submission`,
      createdAt: now,
    });

    return NextResponse.json({
      success: true,
      message: "Revised manuscript resubmitted for review.",
    });
  } catch (error) {
    console.error("Researcher resubmit error:", error);
    return NextResponse.json({ success: false, message: "Unable to resubmit." }, { status: 500 });
  }
}
