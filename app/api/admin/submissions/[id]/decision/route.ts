import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getExistingCollections,
  logAdminAction,
  safeObjectId,
  str,
  strOrNull,
} from "@/lib/admin-dashboard";
import type { AdminActivityType, ApprovalItemSource } from "@/lib/admin-types";

type DecisionAction = "approve" | "reject" | "request_revision";

const DECISION_TO_STATUS: Record<
  ApprovalItemSource,
  Record<DecisionAction, string>
> = {
  research_submission: {
    approve: "approved",
    reject: "rejected",
    request_revision: "revision_requested",
  },
  paper: {
    approve: "published",
    reject: "rejected",
    request_revision: "revision_requested",
  },
  project: {
    approve: "Ongoing",
    reject: "Rejected",
    request_revision: "Under Review",
  },
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const oid = safeObjectId(id);
    if (!oid) {
      return NextResponse.json(
        { success: false, message: "Invalid submission ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      source?: ApprovalItemSource;
      decision?: DecisionAction;
      comments?: string;
    } | null;

    const decision = body?.decision;
    if (
      decision !== "approve" &&
      decision !== "reject" &&
      decision !== "request_revision"
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid review decision." },
        { status: 400 }
      );
    }

    const comments = typeof body?.comments === "string" ? body.comments.trim() : "";
    if (comments.length > 2000) {
      return NextResponse.json(
        { success: false, message: "Review comments must be 2000 characters or fewer." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const searchOrder: ApprovalItemSource[] = body?.source
      ? [
          body.source,
          ...(["research_submission", "paper", "project"] as ApprovalItemSource[]).filter(
            (s) => s !== body.source
          ),
        ]
      : ["research_submission", "paper", "project"];

    let colName = "";
    let source: ApprovalItemSource | null = null;
    let doc: Record<string, unknown> | null = null;

    for (const candidate of searchOrder) {
      const name =
        candidate === "research_submission"
          ? "research_submissions"
          : candidate === "paper"
          ? "papers"
          : "projects";
      if (!existing.has(name)) continue;
      const found = await db.collection(name).findOne({ _id: oid });
      if (found) {
        colName = name;
        source = candidate;
        doc = found as Record<string, unknown>;
        break;
      }
    }

    if (!source || !doc) {
      return NextResponse.json(
        { success: false, message: "Submission record not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const newStatus = DECISION_TO_STATUS[source][decision];
    const title = str(doc.projectTitle) || str(doc.title) || "Submission";

    const decisionRecord = {
      submissionId: id,
      source,
      decision,
      statusAfter: newStatus,
      adminId: auth.admin.id,
      adminName: auth.admin.fullName,
      comments: comments || null,
      decidedAt: now,
    };

    const setFields: Record<string, unknown> = {
      status: newStatus,
      reviewedByAdminId: auth.admin.id,
      reviewedByAdminName: auth.admin.fullName,
      reviewedAt: now,
      reviewComments: comments || null,
      updatedAt: now,
    };

    if (source === "paper" && decision === "approve") {
      setFields.publishedAt = now;
    }

    await db.collection(colName).updateOne(
      { _id: oid },
      {
        $set: setFields,
        $push: {
          decisionHistory: decisionRecord,
        },
      } as never
    );

    // Record audit log entry
    const actType: AdminActivityType =
      decision === "approve"
        ? source === "paper"
          ? "paper_published"
          : source === "project"
          ? "project_approved"
          : "submission_approved"
        : decision === "reject"
        ? "submission_rejected"
        : "revision_requested";

    const verb =
      decision === "approve"
        ? source === "paper"
          ? "Paper published"
          : source === "project"
          ? "Project approved"
          : "Submission approved"
        : decision === "reject"
        ? "Submission rejected"
        : "Revision requested";

    await logAdminAction(db, {
      admin: auth.admin,
      type: actType,
      title: verb,
      description: comments
        ? `${verb}: "${comments.slice(0, 120)}${comments.length > 120 ? "…" : ""}"`
        : `${verb} by ${auth.admin.fullName}.`,
      subject: title,
      entityType: source,
      entityId: id,
      href: `/admin/submissions/${id}?source=${source}`,
      metadata: { decision, newStatus },
    });

    // Notify the submitter (if linked) so student dashboard/notifications stay in sync
    const ownerIdStr =
      strOrNull(doc.studentId) ?? strOrNull(doc.authorId) ?? strOrNull(doc.ownerId);
    if (ownerIdStr && ObjectId.isValid(ownerIdStr)) {
      const ownerObjId = new ObjectId(ownerIdStr);
      await db.collection("notifications").insertOne({
        studentId: ownerObjId,
        userId: ownerObjId,
        title: `${verb}: ${title}`,
        message: comments
          ? `Admin feedback: ${comments}`
          : `Your ${source.replace("_", " ")} status is now "${newStatus}".`,
        read: false,
        category: "submission_review",
        href: "/student/projects",
        createdAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      message: `${verb} successfully.`,
      status: newStatus,
      decision: decisionRecord,
    });
  } catch (error) {
    console.error("Admin submission decision error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to record review decision." },
      { status: 500 }
    );
  }
}
