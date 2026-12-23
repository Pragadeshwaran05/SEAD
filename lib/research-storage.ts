import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "stream";
import clientPromise from "@/lib/mongodb";
import type { UploadedDocumentMeta } from "@/lib/research-types";

const BUCKET_NAME = "research_files";

export interface StoredFileMetadata {
  studentId: string;
  submissionId: string | null;
  category: "proposal" | "supporting";
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export async function uploadResearchFileToGridFS(params: {
  studentId: string;
  submissionId: string | null;
  category: "proposal" | "supporting";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<UploadedDocumentMeta> {
  const client = await clientPromise;
  const db = client.db("sead");
  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });

  const uploadedAt = new Date().toISOString();
  const safeName = params.fileName.replace(/[^\w.\- ()]/g, "_").slice(0, 180);

  const metadata: StoredFileMetadata = {
    studentId: params.studentId,
    submissionId: params.submissionId,
    category: params.category,
    originalName: safeName,
    mimeType: params.mimeType,
    size: params.buffer.length,
    uploadedAt,
  };

  const uploadStream = bucket.openUploadStream(safeName, {
    metadata,
  });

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
    mimeType: params.mimeType,
    category: params.category,
    uploadedAt,
  };
}

export async function getAuthorizedResearchFile(
  fileId: string,
  studentId: string
) {
  if (!ObjectId.isValid(fileId)) {
    return null;
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const objectId = new ObjectId(fileId);

  const fileDoc = await db
    .collection(`${BUCKET_NAME}.files`)
    .findOne({ _id: objectId });

  if (!fileDoc) {
    return null;
  }

  const meta = (fileDoc.metadata ?? {}) as Partial<StoredFileMetadata>;
  if (meta.studentId !== studentId) {
    return null;
  }

  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });
  const stream = bucket.openDownloadStream(objectId);

  return {
    fileName: meta.originalName || fileDoc.filename || "document",
    mimeType: meta.mimeType || "application/octet-stream",
    size: typeof fileDoc.length === "number" ? fileDoc.length : meta.size ?? 0,
    stream,
  };
}

export async function deleteAuthorizedResearchFile(
  fileId: string,
  studentId: string
): Promise<boolean> {
  if (!ObjectId.isValid(fileId)) {
    return false;
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const objectId = new ObjectId(fileId);

  const fileDoc = await db
    .collection(`${BUCKET_NAME}.files`)
    .findOne({ _id: objectId });

  if (!fileDoc) {
    return false;
  }

  const meta = (fileDoc.metadata ?? {}) as Partial<StoredFileMetadata>;
  if (meta.studentId !== studentId) {
    return false;
  }

  const bucket = new GridFSBucket(db, { bucketName: BUCKET_NAME });
  await bucket.delete(objectId);
  return true;
}
