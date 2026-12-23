import path from "path";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import {
  MAX_SUPPORTING_FILES,
  PROPOSAL_MAX_BYTES,
  SUPPORTING_FILE_EXTENSIONS,
  SUPPORTING_MAX_BYTES,
  SUPPORTING_MIME_TYPES,
} from "@/lib/research-config";
import { uploadResearchFileToGridFS } from "@/lib/research-storage";
import { verifyFileMagicBytes } from "@/lib/research-validation";

export async function POST(request: Request) {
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

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const categoryRaw = formData.get("category");
    const submissionIdRaw = formData.get("submissionId");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No file provided for upload." },
        { status: 400 }
      );
    }

    const category =
      categoryRaw === "proposal"
        ? "proposal"
        : categoryRaw === "supporting"
        ? "supporting"
        : null;

    if (!category) {
      return NextResponse.json(
        { success: false, message: "Invalid document category." },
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

    if (category === "proposal") {
      if (
        ext !== ".pdf" ||
        (mimeType && mimeType !== "application/pdf")
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Research Proposal must be a PDF document (.pdf).",
          },
          { status: 400 }
        );
      }
      if (fileEntry.size > PROPOSAL_MAX_BYTES) {
        return NextResponse.json(
          {
            success: false,
            message: "Research Proposal PDF must not exceed 10 MB.",
          },
          { status: 400 }
        );
      }
    } else {
      if (!(SUPPORTING_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Supporting document type not allowed. Allowed: PDF, DOCX, XLSX, CSV, JPG, PNG.",
          },
          { status: 400 }
        );
      }
      if (mimeType && !SUPPORTING_MIME_TYPES.has(mimeType)) {
        return NextResponse.json(
          {
            success: false,
            message: "Unsupported MIME type for supporting document.",
          },
          { status: 400 }
        );
      }
      if (fileEntry.size > SUPPORTING_MAX_BYTES) {
        return NextResponse.json(
          {
            success: false,
            message: "Each supporting document must not exceed 10 MB.",
          },
          { status: 400 }
        );
      }
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!verifyFileMagicBytes(buffer, ext)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "File signature does not match its extension. Please upload a valid file.",
        },
        { status: 400 }
      );
    }

    const submissionId =
      typeof submissionIdRaw === "string" && ObjectId.isValid(submissionIdRaw)
        ? submissionIdRaw
        : null;

    if (submissionId && category === "supporting") {
      const client = await clientPromise;
      const db = client.db("sead");
      const draftDoc = await db.collection("research_submissions").findOne({
        _id: new ObjectId(submissionId),
        studentId: new ObjectId(auth.student.id),
      });
      const existingSupporting = Array.isArray(
        draftDoc?.documents?.supportingFiles
      )
        ? draftDoc.documents.supportingFiles
        : [];
      if (existingSupporting.length >= MAX_SUPPORTING_FILES) {
        return NextResponse.json(
          {
            success: false,
            message: `Maximum of ${MAX_SUPPORTING_FILES} supporting documents allowed.`,
          },
          { status: 400 }
        );
      }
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

    const uploadedMeta = await uploadResearchFileToGridFS({
      studentId: auth.student.id,
      submissionId,
      category,
      fileName,
      mimeType: resolvedMime,
      buffer,
    });

    // If attached to an existing student draft, immediately persist the reference
    if (submissionId) {
      const client = await clientPromise;
      const db = client.db("sead");
      const studentFilter = {
        _id: new ObjectId(submissionId),
        studentId: { $in: [new ObjectId(auth.student.id), auth.student.id] },
        status: "draft",
      };
      if (category === "proposal") {
        await db.collection("research_submissions").updateOne(studentFilter, {
          $set: {
            "documents.proposalPdf": uploadedMeta,
            updatedAt: new Date(),
          },
        });
      } else {
        await db.collection("research_submissions").updateOne(studentFilter, {
          $push: {
            "documents.supportingFiles": uploadedMeta as never,
          },
          $set: { updatedAt: new Date() },
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        file: uploadedMeta,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("File upload error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to upload file." },
      { status: 500 }
    );
  }
}
