import { NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getExistingCollections,
  safeObjectId,
  str,
  strOrNull,
  toIsoOrNull,
} from "@/lib/admin-dashboard";
import type { AdminSubmissionDetail, ApprovalItemSource } from "@/lib/admin-types";

export async function GET(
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

    const { searchParams } = new URL(request.url);
    const requestedSource = searchParams.get("source") as ApprovalItemSource | null;

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const searchOrder: ApprovalItemSource[] = requestedSource
      ? [
          requestedSource,
          ...(["research_submission", "paper", "project"] as ApprovalItemSource[]).filter(
            (s) => s !== requestedSource
          ),
        ]
      : ["research_submission", "paper", "project"];

    let foundDoc: Document | null = null;
    let foundSource: ApprovalItemSource | null = null;

    for (const src of searchOrder) {
      const colName =
        src === "research_submission"
          ? "research_submissions"
          : src === "paper"
          ? "papers"
          : "projects";
      if (!existing.has(colName)) continue;
      const doc = await db.collection(colName).findOne({ _id: oid });
      if (doc) {
        foundDoc = doc;
        foundSource = src;
        break;
      }
    }

    if (!foundDoc || !foundSource) {
      return NextResponse.json(
        { success: false, message: "Submission record not found." },
        { status: 404 }
      );
    }

    let submitterName: string | null = strOrNull(foundDoc.authors) ?? strOrNull(foundDoc.ownerName);
    let submitterEmail: string | null = strOrNull(foundDoc.authorEmail);
    let institution: string | null = strOrNull(foundDoc.institution);

    const ownerIdStr =
      strOrNull(foundDoc.studentId) ??
      strOrNull(foundDoc.authorId) ??
      strOrNull(foundDoc.ownerId);
    if (ownerIdStr && ObjectId.isValid(ownerIdStr) && existing.has("users")) {
      const owner = await db
        .collection("users")
        .findOne(
          { _id: new ObjectId(ownerIdStr) },
          { projection: { fullName: 1, email: 1, institution: 1 } }
        );
      if (owner) {
        if (!submitterName) submitterName = strOrNull(owner.fullName);
        if (!submitterEmail) submitterEmail = strOrNull(owner.email);
        if (!institution) institution = strOrNull(owner.institution);
      }
    }

    const docsObj = (foundDoc.documents ?? {}) as Record<string, unknown>;
    const documents: AdminSubmissionDetail["documents"] = [];
    if (docsObj.proposalPdf && typeof docsObj.proposalPdf === "object") {
      const p = docsObj.proposalPdf as Record<string, unknown>;
      if (typeof p.fileId === "string") {
        documents.push({
          fileId: p.fileId,
          fileName: str(p.fileName) || "Proposal.pdf",
          fileSize: typeof p.fileSize === "number" ? p.fileSize : 0,
          category: "Proposal PDF",
        });
      }
    }
    if (Array.isArray(docsObj.supportingFiles)) {
      for (const f of docsObj.supportingFiles) {
        if (!f || typeof f !== "object") continue;
        const sf = f as Record<string, unknown>;
        if (typeof sf.fileId === "string") {
          documents.push({
            fileId: sf.fileId,
            fileName: str(sf.fileName) || "Supporting Document",
            fileSize: typeof sf.fileSize === "number" ? sf.fileSize : 0,
            category: "Supporting File",
          });
        }
      }
    }

    const rawInfo = (foundDoc.researchInformation ?? {}) as Record<string, unknown>;
    const researchInformation: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawInfo)) {
      if (typeof v === "string" && v.trim()) {
        researchInformation[k] = v.trim();
      }
    }

    const rawHistory = Array.isArray(foundDoc.decisionHistory)
      ? foundDoc.decisionHistory
      : [];
    const decisionHistory = rawHistory
      .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
      .map((entry) => ({
        decision: str(entry.decision),
        adminName: str(entry.adminName) || "Administrator",
        adminId: str(entry.adminId),
        comments: strOrNull(entry.comments),
        decidedAt: toIsoOrNull(entry.decidedAt) ?? new Date().toISOString(),
      }))
      .sort((a, b) => new Date(b.decidedAt).getTime() - new Date(a.decidedAt).getTime());

    const collab = (foundDoc.collaboratorPreferences ?? null) as Record<string, unknown> | null;
    const prefs = (foundDoc.projectPreferences ?? null) as Record<string, unknown> | null;

    const detail: AdminSubmissionDetail = {
      id: foundDoc._id.toString(),
      source: foundSource,
      sourceLabel:
        foundSource === "paper"
          ? "Research Paper"
          : foundSource === "project"
          ? "Research Project"
          : str(foundDoc.projectType) || "Research Proposal",
      referenceId: strOrNull(foundDoc.referenceId),
      title:
        str(foundDoc.projectTitle) || str(foundDoc.title) || "Untitled Submission",
      domain:
        str(foundDoc.researchDomain) || str(foundDoc.domain) || "General Research",
      projectType: strOrNull(foundDoc.projectType),
      status: str(foundDoc.status) || "submitted",
      submitterName,
      submitterEmail,
      institution,
      submittedAt: toIsoOrNull(foundDoc.submittedAt) ?? toIsoOrNull(foundDoc.createdAt),
      updatedAt: toIsoOrNull(foundDoc.updatedAt) ?? toIsoOrNull(foundDoc.createdAt),
      reviewedAt: toIsoOrNull(foundDoc.reviewedAt),
      reviewComments: strOrNull(foundDoc.reviewComments),
      hasDocument: documents.length > 0,
      problemStatement: strOrNull(foundDoc.problemStatement),
      proposedSolution: strOrNull(foundDoc.proposedSolution),
      expectedImpact: strOrNull(foundDoc.expectedImpact),
      abstract: strOrNull(foundDoc.abstract),
      authors: strOrNull(foundDoc.authors),
      journal: strOrNull(foundDoc.journal),
      researchInformation,
      collaboratorPreferences: collab
        ? {
            collaborationType: str(collab.collaborationType) || undefined,
            requiredCollaboratorsCount:
              typeof collab.requiredCollaboratorsCount === "number"
                ? collab.requiredCollaboratorsCount
                : undefined,
            preferredMentorExpertise: str(collab.preferredMentorExpertise) || undefined,
            requiredTechnicalSkills: str(collab.requiredTechnicalSkills) || undefined,
          }
        : null,
      projectPreferences: prefs
        ? {
            expectedDuration: str(prefs.expectedDuration) || undefined,
            preferredStartDate: str(prefs.preferredStartDate) || undefined,
            expectedCompletionDate: str(prefs.expectedCompletionDate) || undefined,
            workingMode: str(prefs.workingMode) || undefined,
            engagementType: str(prefs.engagementType) || undefined,
          }
        : null,
      documents,
      decisionHistory,
    };

    return NextResponse.json({ success: true, detail });
  } catch (error) {
    console.error("Admin submission detail GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load submission details." },
      { status: 500 }
    );
  }
}
