import { GridFSBucket, ObjectId } from "mongodb";
import { Readable } from "stream";
import clientPromise from "@/lib/mongodb";

const TEAM_BUCKET_NAME = "team_files";

export interface TeamStoredFileMeta {
  teamId: string;
  uploadedByUserId: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export async function uploadTeamFileToGridFS(params: {
  teamId: string;
  uploadedByUserId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ fileId: string; fileName: string; fileSize: number; uploadedAt: string }> {
  const client = await clientPromise;
  const db = client.db("sead");
  const bucket = new GridFSBucket(db, { bucketName: TEAM_BUCKET_NAME });

  const uploadedAt = new Date().toISOString();
  const safeName = params.fileName.replace(/[^\w.\- ()]/g, "_").slice(0, 180);

  const metadata: TeamStoredFileMeta = {
    teamId: params.teamId,
    uploadedByUserId: params.uploadedByUserId,
    originalName: safeName,
    mimeType: params.mimeType,
    size: params.buffer.length,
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
    uploadedAt,
  };
}

export async function getAuthorizedTeamFile(fileId: string, teamId: string) {
  if (!ObjectId.isValid(fileId)) {
    return null;
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const objectId = new ObjectId(fileId);

  const fileDoc = await db
    .collection(`${TEAM_BUCKET_NAME}.files`)
    .findOne({ _id: objectId });

  if (!fileDoc) {
    return null;
  }

  const meta = (fileDoc.metadata ?? {}) as Partial<TeamStoredFileMeta>;
  if (meta.teamId !== teamId) {
    return null;
  }

  const bucket = new GridFSBucket(db, { bucketName: TEAM_BUCKET_NAME });
  const stream = bucket.openDownloadStream(objectId);

  return {
    fileName: meta.originalName || fileDoc.filename || "document",
    mimeType: meta.mimeType || "application/octet-stream",
    size: typeof fileDoc.length === "number" ? fileDoc.length : meta.size ?? 0,
    stream,
  };
}

export async function deleteTeamFileFromGridFS(
  fileId: string,
  teamId: string
): Promise<boolean> {
  if (!ObjectId.isValid(fileId)) {
    return false;
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const objectId = new ObjectId(fileId);

  const fileDoc = await db
    .collection(`${TEAM_BUCKET_NAME}.files`)
    .findOne({ _id: objectId });

  if (!fileDoc) {
    return false;
  }

  const meta = (fileDoc.metadata ?? {}) as Partial<TeamStoredFileMeta>;
  if (meta.teamId !== teamId) {
    return false;
  }

  const bucket = new GridFSBucket(db, { bucketName: TEAM_BUCKET_NAME });
  await bucket.delete(objectId);
  return true;
}
