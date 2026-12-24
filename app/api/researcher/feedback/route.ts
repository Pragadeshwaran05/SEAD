import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { rIsoOrNull, rObjId, rStr, rStrOrNull, userIdCandidates } from "@/lib/researcher-utils";
import type { ReviewerFeedbackItem } from "@/lib/researcher-types";

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    // Fetch only submissions owned by this researcher
    const subs = await db
      .collection("research_submissions")
      .find(
        {
          $or: [
            { researcherId: { $in: candidates } },
            { authorId: { $in: candidates } },
            { studentId: { $in: candidates } },
          ],
        },
        { projection: { projectTitle: 1, title: 1, paperId: 1, status: 1, reviewComments: 1, reviewedByAdminName: 1, reviewedAt: 1, decisionHistory: 1 } }
      )
      .toArray();

    const subIds = subs.map((s) => s._id.toString());
    const subTitleMap = new Map(
      subs.map((s) => [s._id.toString(), rStr(s.projectTitle) || rStr(s.title) || "Submission"])
    );

    const feedbackItems: ReviewerFeedbackItem[] = [];

    if (subIds.length > 0) {
      const fbDocs = await db
        .collection("reviewer_feedback")
        .find({ submissionId: { $in: subIds } })
        .sort({ createdAt: -1 })
        .toArray();

      for (const f of fbDocs) {
        const sid = rStr(f.submissionId);
        feedbackItems.push({
          id: f._id.toString(),
          submissionId: sid,
          paperId: rStrOrNull(f.paperId),
          paperTitle: rStr(f.paperTitle) || subTitleMap.get(sid) || "Research Paper",
          reviewerName: rStr(f.reviewerName) || "Assigned Reviewer",
          reviewStatus: rStr(f.reviewStatus) || "Reviewed",
          comments: rStr(f.comments),
          revisionRequests: rStrOrNull(f.revisionRequests),
          researcherResponse: rStrOrNull(f.researcherResponse),
          respondedAt: rIsoOrNull(f.respondedAt),
          feedbackDate: rIsoOrNull(f.createdAt) ?? new Date().toISOString(),
        });
      }
    }

    // Include admin review decisions stored directly on submissions
    for (const s of subs) {
      const comments = rStr(s.reviewComments);
      if (comments && !feedbackItems.some((item) => item.submissionId === s._id.toString() && item.comments === comments)) {
        feedbackItems.push({
          id: `subfb-${s._id.toString()}`,
          submissionId: s._id.toString(),
          paperId: rStrOrNull(s.paperId),
          paperTitle: rStr(s.projectTitle) || rStr(s.title) || "Submission",
          reviewerName: rStr(s.reviewedByAdminName) || "Platform Reviewer",
          reviewStatus: rStr(s.status) || "Reviewed",
          comments,
          revisionRequests: rStr(s.status).toLowerCase().includes("revision") ? comments : null,
          researcherResponse: null,
          respondedAt: null,
          feedbackDate: rIsoOrNull(s.reviewedAt) ?? new Date().toISOString(),
        });
      }
    }

    feedbackItems.sort(
      (a, b) => new Date(b.feedbackDate).getTime() - new Date(a.feedbackDate).getTime()
    );

    return NextResponse.json({ success: true, items: feedbackItems });
  } catch (error) {
    console.error("Researcher feedback GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load reviewer feedback." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      feedbackId?: string;
      response?: string;
    } | null;

    const responseText = rStr(body?.response);
    if (!responseText || responseText.length < 3) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid response." },
        { status: 400 }
      );
    }

    const fbOid = body?.feedbackId ? rObjId(body.feedbackId) : null;
    if (!fbOid) {
      return NextResponse.json(
        { success: false, message: "Cannot respond to this feedback record." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const fb = await db.collection("reviewer_feedback").findOne({ _id: fbOid });
    if (!fb) {
      return NextResponse.json({ success: false, message: "Feedback record not found." }, { status: 404 });
    }

    // Verify ownership via parent submission
    const subOid = rObjId(rStr(fb.submissionId));
    const candidates = userIdCandidates(auth.researcher.id);
    const owns = subOid
      ? await db.collection("research_submissions").findOne({
          _id: subOid,
          $or: [
            { researcherId: { $in: candidates } },
            { authorId: { $in: candidates } },
            { studentId: { $in: candidates } },
          ],
        })
      : null;

    if (!owns) {
      return NextResponse.json({ success: false, message: "Access denied." }, { status: 403 });
    }

    // Researchers can only save their response — NEVER modify reviewer comments or final decisions
    await db.collection("reviewer_feedback").updateOne(
      { _id: fbOid },
      {
        $set: {
          researcherResponse: responseText,
          respondedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ success: true, message: "Response submitted." });
  } catch (error) {
    console.error("Researcher feedback POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to submit response." }, { status: 500 });
  }
}
