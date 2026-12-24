import { NextResponse } from "next/server";
import { getAuthenticatedResearcher } from "@/lib/researcher-auth";
import { getAuthenticatedAdmin } from "@/lib/admin-auth";
import { openAuthorizedResearcherFile } from "@/lib/researcher-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const rAuth = await getAuthenticatedResearcher();
    let userId = "";
    let userRole = "";

    if (rAuth.status === "authenticated") {
      userId = rAuth.researcher.id;
      userRole = "researcher";
    } else {
      const aAuth = await getAuthenticatedAdmin();
      if (aAuth.status === "authenticated") {
        userId = aAuth.admin.id;
        userRole = "admin";
      }
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const file = await openAuthorizedResearcherFile({ fileId, userId, userRole });
    if (!file) {
      return NextResponse.json(
        { success: false, message: "File not found or access denied." },
        { status: 404 }
      );
    }

    const chunks: Buffer[] = [];
    for await (const chunk of file.stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": `inline; filename="${file.fileName.replace(/["\r\n]/g, "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Researcher file GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to retrieve file." },
      { status: 500 }
    );
  }
}
