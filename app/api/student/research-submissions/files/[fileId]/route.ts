import { NextResponse } from "next/server";
import { Readable } from "stream";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import {
  deleteAuthorizedResearchFile,
  getAuthorizedResearchFile,
} from "@/lib/research-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const { fileId } = await context.params;
    const file = await getAuthorizedResearchFile(fileId, auth.student.id);

    if (!file) {
      return NextResponse.json(
        { success: false, message: "Document not found." },
        { status: 404 }
      );
    }

    const webStream = Readable.toWeb(file.stream) as ReadableStream<Uint8Array>;
    const encodedName = encodeURIComponent(file.fileName);

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.size),
        "Content-Disposition": `inline; filename="${encodedName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("File download error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to retrieve document." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const { fileId } = await context.params;
    const deleted = await deleteAuthorizedResearchFile(fileId, auth.student.id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Document not found or access denied." },
        { status: 404 }
      );
    }

    // Detach file reference from any student drafts
    const client = await clientPromise;
    const db = client.db("sead");
    const studentFilter = {
      studentId: { $in: [new ObjectId(auth.student.id), auth.student.id] },
      status: "draft",
    };

    await Promise.all([
      db.collection("research_submissions").updateMany(
        { ...studentFilter, "documents.proposalPdf.fileId": fileId },
        { $set: { "documents.proposalPdf": null, updatedAt: new Date() } }
      ),
      db.collection("research_submissions").updateMany(
        { ...studentFilter, "documents.supportingFiles.fileId": fileId },
        {
          $pull: {
            "documents.supportingFiles": { fileId } as never,
          },
          $set: { updatedAt: new Date() },
        }
      ),
    ]);

    return NextResponse.json({
      success: true,
      message: "Document deleted.",
    });
  } catch (error) {
    console.error("File delete error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete document." },
      { status: 500 }
    );
  }
}
