import path from "path";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import {
  assertTeamMembership,
  getSelectedTeamWorkspace,
  logTeamActivity,
} from "@/lib/team-service";
import {
  deleteTeamFileFromGridFS,
  uploadTeamFileToGridFS,
} from "@/lib/team-storage";
import { verifyFileMagicBytes } from "@/lib/research-validation";
import {
  DOCUMENT_CATEGORIES,
  TEAM_DOCUMENT_EXTENSIONS,
  TEAM_DOCUMENT_MAX_BYTES,
  TEAM_DOCUMENT_MIME_TYPES,
  type DocumentCategory,
} from "@/lib/team-types";

export async function POST(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc } = await assertTeamMembership(teamId, auth.student);

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const titleRaw = formData.get("title");
    const categoryRaw = formData.get("category");
    const existingDocumentIdRaw = formData.get("documentId");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Select a file to upload." },
        { status: 400 }
      );
    }

    const fileName = fileEntry.name || "document";
    const ext = path.extname(fileName).toLowerCase();
    const mimeType = (fileEntry.type || "").toLowerCase();

    if (fileEntry.size <= 0) {
      return NextResponse.json(
        { success: false, message: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    if (!(TEAM_DOCUMENT_EXTENSIONS as readonly string[]).includes(ext)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Allowed formats: PDF, DOCX, XLSX, CSV, JPG, PNG.",
        },
        { status: 400 }
      );
    }

    if (mimeType && !TEAM_DOCUMENT_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { success: false, message: "Unsupported document MIME type." },
        { status: 400 }
      );
    }

    if (fileEntry.size > TEAM_DOCUMENT_MAX_BYTES) {
      return NextResponse.json(
        { success: false, message: "File size must not exceed 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    if (!verifyFileMagicBytes(buffer, ext)) {
      return NextResponse.json(
        {
          success: false,
          message: "File content signature does not match extension.",
        },
        { status: 400 }
      );
    }

    const resolvedMime =
      mimeType ||
      (ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".csv"
        ? "text/csv"
        : "application/octet-stream");

    const stored = await uploadTeamFileToGridFS({
      teamId,
      uploadedByUserId: auth.student.id,
      fileName,
      mimeType: resolvedMime,
      buffer,
    });

    const now = new Date();
    const actorObjId = new ObjectId(auth.student.id);

    // Version update if documentId provided
    if (
      typeof existingDocumentIdRaw === "string" &&
      ObjectId.isValid(existingDocumentIdRaw)
    ) {
      const existingDoc = await db.collection("shared_documents").findOne({
        _id: new ObjectId(existingDocumentIdRaw),
        teamId: teamDoc._id,
      });

      if (existingDoc) {
        const nextVersion =
          (typeof existingDoc.version === "number" ? existingDoc.version : 1) +
          1;
        await db.collection("shared_documents").updateOne(
          { _id: existingDoc._id },
          {
            $set: {
              fileId: stored.fileId,
              fileName: stored.fileName,
              fileSize: stored.fileSize,
              mimeType: resolvedMime,
              version: nextVersion,
              uploadedByUserId: actorObjId,
              uploadedByName: auth.student.fullName,
              updatedAt: now,
            },
            $push: {
              versions: {
                version: nextVersion,
                fileId: stored.fileId,
                fileName: stored.fileName,
                fileSize: stored.fileSize,
                uploadedByName: auth.student.fullName,
                uploadedAt: now,
              } as never,
            },
          }
        );

        await logTeamActivity(db, {
          teamId: teamDoc._id as ObjectId,
          type: "document_uploaded",
          title: "Document updated",
          description: `${auth.student.fullName} uploaded v${nextVersion} of ${stored.fileName}`,
          actorUserId: actorObjId,
          actorName: auth.student.fullName,
        });

        const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
        return NextResponse.json(
          {
            success: true,
            message: `Uploaded version ${nextVersion}.`,
            workspace,
          },
          { status: 201 }
        );
      }
    }

    const category: DocumentCategory =
      typeof categoryRaw === "string" &&
      (DOCUMENT_CATEGORIES as readonly string[]).includes(categoryRaw)
        ? (categoryRaw as DocumentCategory)
        : "Project Reports";

    const title =
      typeof titleRaw === "string" && titleRaw.trim()
        ? titleRaw.trim().slice(0, 140)
        : stored.fileName;

    await db.collection("shared_documents").insertOne({
      teamId: teamDoc._id,
      title,
      category,
      fileId: stored.fileId,
      fileName: stored.fileName,
      fileSize: stored.fileSize,
      mimeType: resolvedMime,
      version: 1,
      versions: [
        {
          version: 1,
          fileId: stored.fileId,
          fileName: stored.fileName,
          fileSize: stored.fileSize,
          uploadedByName: auth.student.fullName,
          uploadedAt: now,
        },
      ],
      uploadedByUserId: actorObjId,
      uploadedByName: auth.student.fullName,
      createdAt: now,
      updatedAt: now,
    });

    await logTeamActivity(db, {
      teamId: teamDoc._id as ObjectId,
      type: "document_uploaded",
      title: "Document uploaded",
      description: `${auth.student.fullName} uploaded ${stored.fileName}`,
      actorUserId: actorObjId,
      actorName: auth.student.fullName,
    });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json(
      {
        success: true,
        message: "Document uploaded to shared workspace.",
        workspace,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleTeamError(error, "Unable to upload shared document.");
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId } = await context.params;
    const { db, teamDoc, isLeader } = await assertTeamMembership(
      teamId,
      auth.student
    );

    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get("documentId");
    if (!documentId || !ObjectId.isValid(documentId)) {
      return NextResponse.json(
        { success: false, message: "Invalid document ID." },
        { status: 400 }
      );
    }

    const doc = await db.collection("shared_documents").findOne({
      _id: new ObjectId(documentId),
      teamId: teamDoc._id,
    });
    if (!doc) {
      return NextResponse.json(
        { success: false, message: "Document not found." },
        { status: 404 }
      );
    }

    const isUploader =
      doc.uploadedByUserId instanceof ObjectId &&
      doc.uploadedByUserId.toString() === auth.student.id;
    if (!isLeader && !isUploader) {
      return NextResponse.json(
        {
          success: false,
          message: "Only the uploader or Team Leader can delete this file.",
        },
        { status: 403 }
      );
    }

    const versions = Array.isArray(doc.versions) ? doc.versions : [];
    for (const v of versions) {
      if (v && typeof v === "object" && typeof v.fileId === "string") {
        await deleteTeamFileFromGridFS(v.fileId, teamId).catch(() => {});
      }
    }
    if (typeof doc.fileId === "string") {
      await deleteTeamFileFromGridFS(doc.fileId, teamId).catch(() => {});
    }

    await db.collection("shared_documents").deleteOne({ _id: doc._id });

    const workspace = await getSelectedTeamWorkspace(teamId, auth.student);
    return NextResponse.json({
      success: true,
      message: "Document deleted.",
      workspace,
    });
  } catch (error) {
    return handleTeamError(error, "Unable to delete document.");
  }
}
