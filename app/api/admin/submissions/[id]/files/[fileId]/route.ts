import { NextResponse } from "next/server";
import { GridFSBucket, ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import { safeObjectId, str } from "@/lib/admin-dashboard";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { id, fileId } = await context.params;
    const subOid = safeObjectId(id);
    const fileOid = safeObjectId(fileId);
    if (!subOid || !fileOid) {
      return NextResponse.json(
        { success: false, message: "Invalid document identifier." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");

    const submission = await db
      .collection("research_submissions")
      .findOne({ _id: subOid }, { projection: { documents: 1 } });

    if (!submission) {
      return NextResponse.json(
        { success: false, message: "Submission not found." },
        { status: 404 }
      );
    }

    const docsObj = (submission.documents ?? {}) as Record<string, unknown>;
    const allowedIds = new Set<string>();
    if (docsObj.proposalPdf && typeof docsObj.proposalPdf === "object") {
      const p = docsObj.proposalPdf as Record<string, unknown>;
      if (typeof p.fileId === "string") allowedIds.add(p.fileId);
    }
    if (Array.isArray(docsObj.supportingFiles)) {
      for (const f of docsObj.supportingFiles) {
        if (f && typeof f === "object" && typeof (f as Record<string, unknown>).fileId === "string") {
          allowedIds.add((f as Record<string, unknown>).fileId as string);
        }
      }
    }

    if (!allowedIds.has(fileId)) {
      return NextResponse.json(
        { success: false, message: "Document does not belong to this submission." },
        { status: 403 }
      );
    }

    const fileMeta = await db
      .collection("research_files.files")
      .findOne({ _id: new ObjectId(fileOid) });
    if (!fileMeta) {
      return NextResponse.json(
        { success: false, message: "File not found in storage." },
        { status: 404 }
      );
    }

    const bucket = new GridFSBucket(db, { bucketName: "research_files" });
    const stream = bucket.openDownloadStream(fileOid);

    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);

    const meta = (fileMeta.metadata ?? {}) as Record<string, unknown>;
    const mimeType = str(meta.mimeType) || "application/octet-stream";
    const fileName = str(fileMeta.filename) || "document";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `inline; filename="${fileName.replace(/["\r\n]/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Admin submission file GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to retrieve file." },
      { status: 500 }
    );
  }
}
