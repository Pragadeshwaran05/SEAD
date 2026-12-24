import { NextResponse } from "next/server";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  uploadResearcherFile,
  validateResearcherUpload,
  type ResearcherFileCategory,
} from "@/lib/researcher-storage";

const ALLOWED_CATEGORIES = new Set<ResearcherFileCategory>([
  "paper_pdf",
  "project_doc",
  "collaboration_doc",
  "dataset",
  "avatar",
]);

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const formData = await request.formData();
    const file = formData.get("file");
    const rawCat = formData.get("category");
    const rawVisibility = formData.get("visibility");
    const rawTeamId = formData.get("teamId");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Select a valid file to upload." },
        { status: 400 }
      );
    }

    const category =
      typeof rawCat === "string" && ALLOWED_CATEGORIES.has(rawCat as ResearcherFileCategory)
        ? (rawCat as ResearcherFileCategory)
        : "project_doc";

    const validationError = validateResearcherUpload(
      category,
      file.name,
      file.type,
      file.size
    );
    if (validationError) {
      return NextResponse.json(
        { success: false, message: validationError },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const visibility =
      rawVisibility === "public" || rawVisibility === "shared"
        ? rawVisibility
        : category === "avatar"
        ? "public"
        : "private";

    const meta = await uploadResearcherFile({
      ownerId: auth.researcher.id,
      category,
      fileName: file.name,
      mimeType: file.type,
      buffer,
      visibility,
      teamId: typeof rawTeamId === "string" && rawTeamId ? rawTeamId : null,
    });

    return NextResponse.json(
      { success: true, file: meta },
      { status: 201 }
    );
  } catch (error) {
    console.error("Researcher file upload error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to upload file." },
      { status: 500 }
    );
  }
}
