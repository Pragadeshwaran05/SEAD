import crypto from "crypto";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  rIsoOrNull,
  rObjId,
  rStr,
  rStrOrNull,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type { ResearcherSubmissionItem, SubmissionHistoryEntry } from "@/lib/researcher-types";

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const docs = await db
      .collection("research_submissions")
      .find({
        $or: [
          { researcherId: { $in: candidates } },
          { authorId: { $in: candidates } },
          { studentId: { $in: candidates } },
        ],
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    const items: ResearcherSubmissionItem[] = docs.map((d) => {
      const history: SubmissionHistoryEntry[] = Array.isArray(d.history)
        ? d.history
            .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === "object"))
            .map((h) => ({
              status: rStr(h.status),
              note: rStr(h.note),
              actorName: rStr(h.actorName) || "System",
              actorRole: rStr(h.actorRole) || "researcher",
              timestamp: rIsoOrNull(h.timestamp) ?? new Date().toISOString(),
            }))
        : [];
      return {
        id: d._id.toString(),
        referenceId: rStr(d.referenceId) || `SEAD-${d._id.toString().slice(-6).toUpperCase()}`,
        paperId: rStrOrNull(d.paperId),
        paperTitle: rStr(d.projectTitle) || rStr(d.title) || "Untitled Submission",
        domain: rStr(d.researchDomain) || rStr(d.domain) || "General Research",
        status: rStr(d.status) || "Submitted",
        assignedReviewerName: rStrOrNull(d.assignedReviewerName),
        submittedAt: rIsoOrNull(d.submittedAt) ?? rIsoOrNull(d.createdAt),
        updatedAt: rIsoOrNull(d.updatedAt) ?? rIsoOrNull(d.createdAt),
        fileId: rStrOrNull(d.fileId),
        fileName: rStrOrNull(d.fileName),
        revisionCount: typeof d.revisionCount === "number" ? d.revisionCount : 0,
        history,
      };
    });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Researcher submissions GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load submissions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      paperId?: string;
      notes?: string;
    } | null;

    const paperOid = body?.paperId ? rObjId(body.paperId) : null;
    if (!paperOid) {
      return NextResponse.json(
        { success: false, message: "Select a valid paper to submit." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const paper = await db.collection("papers").findOne({
      _id: paperOid,
      $or: [
        { authorId: { $in: candidates } },
        { ownerId: { $in: candidates } },
        { researcherId: { $in: candidates } },
      ],
    });
    if (!paper) {
      return NextResponse.json({ success: false, message: "Paper not found or access denied." }, { status: 404 });
    }

    const statusLower = rStr(paper.status).toLowerCase();
    if (statusLower !== "draft" && !statusLower.includes("revision")) {
      return NextResponse.json(
        { success: false, message: "Only draft papers or papers requiring revision can be submitted." },
        { status: 400 }
      );
    }

    const now = new Date();
    const referenceId = `SEAD-R-${now.getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;
    const ownerOid = new ObjectId(auth.researcher.id);

    const historyEntry: SubmissionHistoryEntry = {
      status: "Submitted",
      note: rStr(body?.notes) || "Submitted by researcher for initial admin verification.",
      actorName: auth.researcher.fullName,
      actorRole: "researcher",
      timestamp: now.toISOString(),
    };

    const subRes = await db.collection("research_submissions").insertOne({
      referenceId,
      paperId: paper._id.toString(),
      projectId: rStrOrNull(paper.projectId),
      projectTitle: rStr(paper.title),
      title: rStr(paper.title),
      researchDomain: rStr(paper.domain) || "General Research",
      domain: rStr(paper.domain) || "General Research",
      abstract: rStr(paper.abstract),
      authors: rStr(paper.authors),
      projectType: "Research Paper",
      researcherId: ownerOid,
      authorId: ownerOid,
      studentId: ownerOid,
      institution: auth.researcher.institution,
      fileId: rStrOrNull(paper.fileId),
      fileName: rStrOrNull(paper.fileName),
      status: "Submitted",
      revisionCount: 0,
      history: [historyEntry],
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection("papers").updateOne(
      { _id: paperOid },
      {
        $set: {
          status: "Submitted",
          submissionId: subRes.insertedId.toString(),
          submittedAt: now,
          updatedAt: now,
        },
      }
    );

    await db.collection("notifications").insertMany([
      {
        userId: ownerOid,
        researcherId: ownerOid,
        title: "Paper submitted for review",
        message: `"${rStr(paper.title)}" (${referenceId}) entered the review workflow.`,
        category: "submission",
        read: false,
        href: "/researcher/submissions",
        createdAt: now,
      },
      {
        audience: "admin",
        title: "New researcher paper submission",
        message: `${auth.researcher.fullName} submitted "${rStr(paper.title)}" (${referenceId}).`,
        category: "submission",
        read: false,
        href: `/admin/submissions/${subRes.insertedId.toString()}?source=research_submission`,
        createdAt: now,
      },
    ]);

    return NextResponse.json(
      {
        success: true,
        message: `Paper submitted (${referenceId}).`,
        id: subRes.insertedId.toString(),
        referenceId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Researcher submissions POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to submit paper." }, { status: 500 });
  }
}
