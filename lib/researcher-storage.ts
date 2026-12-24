import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "stream";
import clientPromise from "@/lib/mongodb";
import type { FileAttachmentMeta } from "@/lib/researcher-types";

const BUCKET_NAME = "researcher_files";

export type ResearcherFileCategory = FileAttachmentMeta["category"];

export const CATEGORY_LIMITS: Record<
  ResearcherFileCategory,
  { maxBytes: number; extensions: string[]; mimes: Set<string> }
> = {
  paper_pdf: {
    maxBytes: 12 * 1024 * 1024,
    extensions: [".pdf"],
    mimes: new Set(["application/pdf"]),
  },
  project_doc: {
    maxBytes: 10 * 1024 * 1024,
    extensions: [".pdf", ".docx", ".doc", ".xlsx", ".pptx", ".csv", ".txt"],
    mimes: new Set([
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/csv",
      "text/plain",
    ]),
  },
  collaboration_doc: {
    maxBytes: 10 * 1024 * 1024,
    extensions: [".pdf", ".docx", ".xlsx", ".csv", ".pptx", ".png", ".jpg", ".jpeg"],
    mimes: new Set([
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/csv",
      "image/png",
      "image/jpeg",
    ]),
  },
  dataset: {
    maxBytes: 16 * 1024 * 1024,
    extensions: [".csv", ".json", ".xlsx", ".xls", ".zip", ".tsv", ".txt", ".parquet"],
    mimes: new Set([
      "text/csv",
      "application/csv",
      "application/json",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "application/zip",
      "application/x-zip-compressed",
      "text/tab-separated-values",
      "text/plain",
      "application/octet-stream",
    ]),
  },
  avatar: {
    maxBytes: 4 * 1024 * 1024,
    extensions: [".png", ".jpg", ".jpeg", ".webp"],
    mimes: new Set(["image/png", "image/jpeg", "image/webp"]),
  },
};

export interface ResearcherStoredFileMeta {
  ownerId: string;
  category: ResearcherFileCategory;
  originalName: string;
  mimeType: string;
  size: number;
  visibility: "private" | "public" | "shared";
  sharedWithUserIds?: string[];
  teamId?: string | null;
  uploadedAt: string;
}

export function validateResearcherUpload(
  category: ResearcherFileCategory,
  fileName: string,
  mimeType: string,
  size: number
): string | null {
  const rule = CATEGORY_LIMITS[category];
  if (!rule) return "Unsupported file category.";
  if (size <= 0) return "Uploaded file is empty.";
  if (size > rule.maxBytes) {
    return `File exceeds the maximum allowed size (${Math.round(
      rule.maxBytes / (1024 * 1024)
    )} MB).`;
  }
  const lower = fileName.toLowerCase();
  const hasValidExt = rule.extensions.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return `Allowed formats: ${rule.extensions.join(", ")}.`;
  }
  if (mimeType && !rule.mimes.has(mimeType) && mimeType !== "application/octet-stream") {
    return `Unsupported MIME type: ${mimeType}.`;
  }
  return null;
}

export async function uploadResearcherFile(params: {
  ownerId: string;
  category: ResearcherFileCategory;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  visibility?: "private" | "public" | "shared";
  teamId?: string | null;
}): Promise<FileAttachmentMeta> {
  const client = await clientPromise;
  const db = client.db("sead");
  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });

  const safeName = params.fileName.replace(/[^\w.\- ()]/g, "_").slice(0, 180);
  const uploadedAt = new Date().toISOString();

  const metadata: ResearcherStoredFileMeta = {
    ownerId: params.ownerId,
    category: params.category,
    originalName: safeName,
    mimeType: params.mimeType || "application/octet-stream",
    size: params.buffer.length,
    visibility: params.visibility ?? (params.category === "avatar" ? "public" : "private"),
    teamId: params.teamId ?? null,
    uploadedAt,
  };

  const uploadStream = bucket.openUploadStream(safeName, { metadata });
  await new Promise<void>((resolve, reject) => {
    Readable.from(params.buffer)
      .pipe(uploadStream)
      .on("error", reject)
      .on("finish", () => resolve());
  });

  return {
    fileId: uploadStream.id.toString(),
    fileName: safeName,
    fileSize: params.buffer.length,
    mimeType: metadata.mimeType,
    category: params.category,
    uploadedAt,
  };
}

export async function openAuthorizedResearcherFile(params: {
  fileId: string;
  userId: string;
  userRole: string;
}) {
  if (!ObjectId.isValid(params.fileId)) return null;

  const client = await clientPromise;
  const db = client.db("sead");
  const oid = new ObjectId(params.fileId);

  const fileDoc = await db
    .collection(`${BUCKET_NAME}.files`)
    .findOne({ _id: oid });
  if (!fileDoc) return null;

  const meta = (fileDoc.metadata ?? {}) as Partial<ResearcherStoredFileMeta>;

  let allowed =
    meta.visibility === "public" ||
    meta.ownerId === params.userId ||
    params.userRole === "admin" ||
    (Array.isArray(meta.sharedWithUserIds) &&
      meta.sharedWithUserIds.includes(params.userId));

  // Allow access if user is a member of the linked collaboration team
  if (!allowed && meta.teamId && ObjectId.isValid(meta.teamId)) {
    const member = await db.collection("team_members").findOne({
      teamId: new ObjectId(meta.teamId),
      userId: ObjectId.isValid(params.userId)
        ? new ObjectId(params.userId)
        : params.userId,
    });
    if (member) allowed = true;
  }

  // Allow access if dataset linked to this file is public
  if (!allowed && meta.category === "dataset") {
    const ds = await db.collection("datasets").findOne({
      "versions.fileId": params.fileId,
      visibility: "public",
    });
    if (ds) allowed = true;
  }

  // Allow access if linked project includes user as collaborator or mentor
  if (!allowed && meta.category === "project_doc") {
    const userOid = ObjectId.isValid(params.userId)
      ? new ObjectId(params.userId)
      : params.userId;
    const project = await db.collection("projects").findOne({
      "documents.fileId": params.fileId,
      $or: [
        { ownerId: userOid },
        { ownerId: params.userId },
        { mentorId: userOid },
        { mentorId: params.userId },
        { memberIds: userOid },
        { memberIds: params.userId },
      ],
    });
    if (project) allowed = true;
  }

  if (!allowed) return null;

  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });
  const stream = bucket.openDownloadStream(oid);

  return {
    fileName: meta.originalName || fileDoc.filename || "file",
    mimeType: meta.mimeType || "application/octet-stream",
    size: typeof fileDoc.length === "number" ? fileDoc.length : meta.size ?? 0,
    stream,
  };
}
