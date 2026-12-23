import { NextResponse } from "next/server";
import { Readable } from "stream";
import { requireStudentApi, handleTeamError } from "@/lib/team-api-auth";
import { assertTeamMembership } from "@/lib/team-service";
import { getAuthorizedTeamFile } from "@/lib/team-storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ teamId: string; fileId: string }> }
) {
  const auth = await requireStudentApi();
  if (!auth.ok) return auth.response;

  try {
    const { teamId, fileId } = await context.params;
    await assertTeamMembership(teamId, auth.student);

    const file = await getAuthorizedTeamFile(fileId, teamId);
    if (!file) {
      return NextResponse.json(
        { success: false, message: "Document not found." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const download = searchParams.get("download") === "1";
    const disposition = download ? "attachment" : "inline";
    const webStream = Readable.toWeb(file.stream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.size),
        "Content-Disposition": `${disposition}; filename="${encodeURIComponent(
          file.fileName
        )}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleTeamError(error, "Unable to retrieve team document.");
  }
}
