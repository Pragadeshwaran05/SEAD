import crypto from "crypto";
import { ObjectId, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import {
  createEmptySubmissionDraft,
  type ResearchSubmissionData,
  type ResearchSubmissionSummary,
  type SubmissionStatus,
  type UploadedDocumentMeta,
} from "@/lib/research-types";
import type { NotificationItem } from "@/lib/student-types";

const COLLECTION_NAME = "research_submissions";

function str(val: unknown): string {
  return typeof val === "string" ? val : "";
}

function iso(val: unknown): string | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val === "string" && val.trim()) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return null;
}

function normalizeDocMeta(raw: unknown): UploadedDocumentMeta | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.fileId !== "string" || !r.fileId) return null;
  return {
    fileId: r.fileId,
    fileName: str(r.fileName) || "document",
    fileSize: typeof r.fileSize === "number" ? r.fileSize : 0,
    mimeType: str(r.mimeType) || "application/octet-stream",
    category: r.category === "proposal" ? "proposal" : "supporting",
    uploadedAt: iso(r.uploadedAt) ?? new Date().toISOString(),
  };
}

function mapSubmissionDoc(doc: Document): ResearchSubmissionData {
  const empty = createEmptySubmissionDraft();
  const info = (doc.researchInformation ?? {}) as Record<string, unknown>;
  const docs = (doc.documents ?? {}) as Record<string, unknown>;
  const collab = (doc.collaboratorPreferences ?? {}) as Record<string, unknown>;
  const prefs = (doc.projectPreferences ?? {}) as Record<string, unknown>;

  const supportingRaw = Array.isArray(docs.supportingFiles)
    ? docs.supportingFiles
    : [];

  const statusVal = str(doc.status);
  const validStatus: SubmissionStatus =
    statusVal === "submitted" ||
    statusVal === "under_review" ||
    statusVal === "approved" ||
    statusVal === "rejected"
      ? statusVal
      : "draft";

  return {
    id: doc._id.toString(),
    referenceId: typeof doc.referenceId === "string" ? doc.referenceId : null,
    projectTitle: str(doc.projectTitle),
    researchDomain: str(doc.researchDomain),
    problemStatement: str(doc.problemStatement),
    proposedSolution: str(doc.proposedSolution),
    expectedImpact: str(doc.expectedImpact),
    projectType:
      (str(doc.projectType) as ResearchSubmissionData["projectType"]) ||
      "Research Project",
    researchInformation: {
      background: str(info.background),
      motivation: str(info.motivation),
      objectives: str(info.objectives),
      researchQuestions: str(info.researchQuestions),
      literatureReview: str(info.literatureReview),
      methodology: str(info.methodology),
      technologiesAndTools: str(info.technologiesAndTools),
      technicalSkillsRequired: str(info.technicalSkillsRequired),
      expectedOutcomes: str(info.expectedOutcomes),
      references: str(info.references),
    },
    documents: {
      proposalPdf: normalizeDocMeta(docs.proposalPdf),
      supportingFiles: supportingRaw
        .map(normalizeDocMeta)
        .filter((f): f is UploadedDocumentMeta => f !== null),
    },
    collaboratorPreferences: {
      collaborationType:
        collab.collaborationType === "Team" ? "Team" : "Individual",
      requiredCollaboratorsCount:
        typeof collab.requiredCollaboratorsCount === "number"
          ? collab.requiredCollaboratorsCount
          : 1,
      collaboratorRolesOrDetails: str(collab.collaboratorRolesOrDetails),
      preferredMentorExpertise: str(collab.preferredMentorExpertise),
      requiredTechnicalSkills: str(collab.requiredTechnicalSkills),
      researchInterests: str(collab.researchInterests),
      interdisciplinaryDomains: Array.isArray(collab.interdisciplinaryDomains)
        ? collab.interdisciplinaryDomains.filter(
            (d): d is string => typeof d === "string"
          )
        : [],
      requiresCoMentor: collab.requiresCoMentor === true,
      coMentorNotes: str(collab.coMentorNotes),
      requiresIndustryAdvisor: collab.requiresIndustryAdvisor === true,
      industryAdvisorNotes: str(collab.industryAdvisorNotes),
    },
    projectPreferences: {
      expectedDuration: str(prefs.expectedDuration),
      preferredStartDate: str(prefs.preferredStartDate),
      expectedCompletionDate: str(prefs.expectedCompletionDate),
      weeklyHours:
        typeof prefs.weeklyHours === "number" ? prefs.weeklyHours : null,
      workingMode:
        (str(prefs.workingMode) as ResearchSubmissionData["projectPreferences"]["workingMode"]) ||
        "",
      engagementType:
        (str(prefs.engagementType) as ResearchSubmissionData["projectPreferences"]["engagementType"]) ||
        "",
      additionalRequirements: str(prefs.additionalRequirements),
    },
    currentStep:
      typeof doc.currentStep === "number" &&
      doc.currentStep >= 1 &&
      doc.currentStep <= 6
        ? doc.currentStep
        : empty.currentStep,
    status: validStatus,
    createdAt: iso(doc.createdAt),
    updatedAt: iso(doc.updatedAt),
    submittedAt: iso(doc.submittedAt),
  };
}

function buildStudentQuery(studentId: string) {
  const candidates = ObjectId.isValid(studentId)
    ? [new ObjectId(studentId), studentId]
    : [studentId];
  return { studentId: { $in: candidates } };
}

export async function getLatestStudentDraft(
  studentId: string,
  requestedDraftId?: string | null
): Promise<ResearchSubmissionData | null> {
  const client = await clientPromise;
  const db = client.db("sead");
  const collection = db.collection(COLLECTION_NAME);

  if (requestedDraftId && ObjectId.isValid(requestedDraftId)) {
    const specific = await collection.findOne({
      _id: new ObjectId(requestedDraftId),
      ...buildStudentQuery(studentId),
      status: "draft",
    });
    if (specific) return mapSubmissionDoc(specific);
  }

  const latest = await collection.findOne(
    {
      ...buildStudentQuery(studentId),
      status: "draft",
    },
    { sort: { updatedAt: -1, createdAt: -1 } }
  );

  return latest ? mapSubmissionDoc(latest) : null;
}

export async function getStudentSubmissionsList(
  studentId: string
): Promise<ResearchSubmissionSummary[]> {
  const client = await clientPromise;
  const db = client.db("sead");
  const docs = await db
    .collection(COLLECTION_NAME)
    .find(buildStudentQuery(studentId))
    .sort({ updatedAt: -1, createdAt: -1 })
    .toArray();

  return docs.map((doc) => {
    const mapped = mapSubmissionDoc(doc);
    return {
      id: mapped.id || doc._id.toString(),
      referenceId: mapped.referenceId ?? null,
      projectTitle: mapped.projectTitle || "Untitled Draft Proposal",
      researchDomain: mapped.researchDomain || "Unspecified Domain",
      projectType: mapped.projectType || "Research Project",
      status: mapped.status,
      currentStep: mapped.currentStep,
      proposalFileName: mapped.documents.proposalPdf?.fileName ?? null,
      supportingCount: mapped.documents.supportingFiles.length,
      updatedAt: mapped.updatedAt ?? null,
      submittedAt: mapped.submittedAt ?? null,
    };
  });
}

function sanitizeSubmissionPayload(
  input: ResearchSubmissionData
): Omit<
  ResearchSubmissionData,
  "id" | "referenceId" | "status" | "createdAt" | "updatedAt" | "submittedAt"
> {
  const step =
    typeof input.currentStep === "number"
      ? Math.max(1, Math.min(6, Math.round(input.currentStep)))
      : 1;

  return {
    projectTitle: str(input.projectTitle).trim(),
    researchDomain: str(input.researchDomain).trim(),
    problemStatement: str(input.problemStatement).trim(),
    proposedSolution: str(input.proposedSolution).trim(),
    expectedImpact: str(input.expectedImpact).trim(),
    projectType: input.projectType || "",
    researchInformation: {
      background: str(input.researchInformation?.background).trim(),
      motivation: str(input.researchInformation?.motivation).trim(),
      objectives: str(input.researchInformation?.objectives).trim(),
      researchQuestions: str(
        input.researchInformation?.researchQuestions
      ).trim(),
      literatureReview: str(input.researchInformation?.literatureReview).trim(),
      methodology: str(input.researchInformation?.methodology).trim(),
      technologiesAndTools: str(
        input.researchInformation?.technologiesAndTools
      ).trim(),
      technicalSkillsRequired: str(
        input.researchInformation?.technicalSkillsRequired
      ).trim(),
      expectedOutcomes: str(input.researchInformation?.expectedOutcomes).trim(),
      references: str(input.researchInformation?.references).trim(),
    },
    documents: {
      proposalPdf: normalizeDocMeta(input.documents?.proposalPdf),
      supportingFiles: Array.isArray(input.documents?.supportingFiles)
        ? input.documents.supportingFiles
            .map(normalizeDocMeta)
            .filter((f): f is UploadedDocumentMeta => f !== null)
        : [],
    },
    collaboratorPreferences: {
      collaborationType:
        input.collaboratorPreferences?.collaborationType === "Team"
          ? "Team"
          : "Individual",
      requiredCollaboratorsCount:
        typeof input.collaboratorPreferences?.requiredCollaboratorsCount ===
        "number"
          ? Math.max(
              1,
              Math.min(
                15,
                Math.round(
                  input.collaboratorPreferences.requiredCollaboratorsCount
                )
              )
            )
          : 1,
      collaboratorRolesOrDetails: str(
        input.collaboratorPreferences?.collaboratorRolesOrDetails
      ).trim(),
      preferredMentorExpertise: str(
        input.collaboratorPreferences?.preferredMentorExpertise
      ).trim(),
      requiredTechnicalSkills: str(
        input.collaboratorPreferences?.requiredTechnicalSkills
      ).trim(),
      researchInterests: str(
        input.collaboratorPreferences?.researchInterests
      ).trim(),
      interdisciplinaryDomains: Array.isArray(
        input.collaboratorPreferences?.interdisciplinaryDomains
      )
        ? input.collaboratorPreferences.interdisciplinaryDomains.filter(
            (d): d is string => typeof d === "string" && d.trim().length > 0
          )
        : [],
      requiresCoMentor:
        input.collaboratorPreferences?.requiresCoMentor === true,
      coMentorNotes: str(
        input.collaboratorPreferences?.coMentorNotes
      ).trim(),
      requiresIndustryAdvisor:
        input.collaboratorPreferences?.requiresIndustryAdvisor === true,
      industryAdvisorNotes: str(
        input.collaboratorPreferences?.industryAdvisorNotes
      ).trim(),
    },
    projectPreferences: {
      expectedDuration: str(input.projectPreferences?.expectedDuration).trim(),
      preferredStartDate: str(
        input.projectPreferences?.preferredStartDate
      ).trim(),
      expectedCompletionDate: str(
        input.projectPreferences?.expectedCompletionDate
      ).trim(),
      weeklyHours:
        typeof input.projectPreferences?.weeklyHours === "number" &&
        Number.isFinite(input.projectPreferences.weeklyHours)
          ? Math.round(input.projectPreferences.weeklyHours)
          : null,
      workingMode: input.projectPreferences?.workingMode || "",
      engagementType: input.projectPreferences?.engagementType || "",
      additionalRequirements: str(
        input.projectPreferences?.additionalRequirements
      ).trim(),
    },
    currentStep: step,
  };
}

export async function verifyStudentOwnedFiles(
  studentId: string,
  documents: ResearchSubmissionData["documents"]
): Promise<boolean> {
  const fileIds: string[] = [];
  if (documents.proposalPdf?.fileId) {
    fileIds.push(documents.proposalPdf.fileId);
  }
  for (const f of documents.supportingFiles) {
    if (f.fileId) fileIds.push(f.fileId);
  }
  if (fileIds.length === 0) return true;

  for (const id of fileIds) {
    if (!ObjectId.isValid(id)) return false;
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const count = await db.collection("research_files.files").countDocuments({
    _id: { $in: fileIds.map((id) => new ObjectId(id)) },
    "metadata.studentId": studentId,
  });

  return count === fileIds.length;
}

export async function saveStudentDraft(
  studentId: string,
  payload: ResearchSubmissionData
): Promise<ResearchSubmissionData> {
  const client = await clientPromise;
  const db = client.db("sead");
  const collection = db.collection(COLLECTION_NAME);

  const sanitized = sanitizeSubmissionPayload(payload);
  const now = new Date();
  const studentObjId = new ObjectId(studentId);

  if (payload.id && ObjectId.isValid(payload.id)) {
    const existing = await collection.findOne({
      _id: new ObjectId(payload.id),
      ...buildStudentQuery(studentId),
      status: "draft",
    });

    if (existing) {
      await collection.updateOne(
        { _id: existing._id },
        {
          $set: {
            ...sanitized,
            updatedAt: now,
          },
        }
      );

      const updated = await collection.findOne({ _id: existing._id });
      if (updated) return mapSubmissionDoc(updated);
    }
  }

  const insertResult = await collection.insertOne({
    studentId: studentObjId,
    ...sanitized,
    referenceId: null,
    status: "draft",
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
  });

  const created = await collection.findOne({ _id: insertResult.insertedId });
  if (!created) {
    throw new Error("Failed to save draft.");
  }
  return mapSubmissionDoc(created);
}

export async function submitStudentResearch(
  studentId: string,
  payload: ResearchSubmissionData
): Promise<ResearchSubmissionData> {
  const client = await clientPromise;
  const db = client.db("sead");
  const collection = db.collection(COLLECTION_NAME);

  const sanitized = sanitizeSubmissionPayload(payload);
  const now = new Date();
  const studentObjId = new ObjectId(studentId);
  const referenceId = `SEAD-${now.getFullYear()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

  let targetId: ObjectId;

  if (payload.id && ObjectId.isValid(payload.id)) {
    const existing = await collection.findOne({
      _id: new ObjectId(payload.id),
      ...buildStudentQuery(studentId),
      status: "draft",
    });

    if (existing) {
      await collection.updateOne(
        { _id: existing._id },
        {
          $set: {
            ...sanitized,
            currentStep: 6,
            referenceId,
            status: "submitted",
            updatedAt: now,
            submittedAt: now,
          },
        }
      );
      targetId = existing._id;
    } else {
      const insertRes = await collection.insertOne({
        studentId: studentObjId,
        ...sanitized,
        currentStep: 6,
        referenceId,
        status: "submitted",
        createdAt: now,
        updatedAt: now,
        submittedAt: now,
      });
      targetId = insertRes.insertedId;
    }
  } else {
    const insertRes = await collection.insertOne({
      studentId: studentObjId,
      ...sanitized,
      currentStep: 6,
      referenceId,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
      submittedAt: now,
    });
    targetId = insertRes.insertedId;
  }

  // Record a real student notification for the submission
  await db.collection("notifications").insertOne({
    studentId: studentObjId,
    userId: studentObjId,
    title: "Research proposal submitted",
    message: `Your proposal "${sanitized.projectTitle}" (${referenceId}) was submitted for mentor matching.`,
    read: false,
    href: "/student/projects",
    createdAt: now,
  });

  const submittedDoc = await collection.findOne({ _id: targetId });
  if (!submittedDoc) {
    throw new Error("Failed to retrieve submitted proposal.");
  }
  return mapSubmissionDoc(submittedDoc);
}

export async function getStudentHeaderNotifications(studentId: string): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  const client = await clientPromise;
  const db = client.db("sead");
  const cols = await db
    .listCollections({ name: "notifications" }, { nameOnly: true })
    .toArray();
  if (cols.length === 0) {
    return { notifications: [], unreadCount: 0 };
  }

  const candidates = ObjectId.isValid(studentId)
    ? [new ObjectId(studentId), studentId]
    : [studentId];

  const docs = await db
    .collection("notifications")
    .find({
      $or: [{ studentId: { $in: candidates } }, { userId: { $in: candidates } }],
    })
    .sort({ createdAt: -1 })
    .limit(8)
    .toArray();

  const notifications: NotificationItem[] = docs.map((doc) => ({
    id: doc._id.toString(),
    title: str(doc.title) || "Notification",
    message: str(doc.message) || "Update in your SEAD workspace",
    read: doc.read === true || doc.isRead === true,
    createdAt: iso(doc.createdAt),
    href: typeof doc.href === "string" ? doc.href : null,
  }));

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
  };
}
