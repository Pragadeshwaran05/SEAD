import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { mapFileMeta, rObjId, rStr, userIdCandidates } from "@/lib/researcher-utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const oid = rObjId(id);
    if (!oid) {
      return NextResponse.json({ success: false, message: "Invalid dataset ID." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await db.collection("datasets").findOne({
      _id: oid,
      ownerId: { $in: userIdCandidates(auth.researcher.id) },
    });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Dataset not found or you lack edit permission." },
        { status: 404 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const now = new Date();
    const setFields: Record<string, unknown> = { updatedAt: now };
    if (body.visibility === "public" || body.visibility === "restricted") {
      setFields.visibility = body.visibility;
    }
    if (typeof body.description === "string") setFields.description = body.description.trim();
    if (typeof body.metadataNotes === "string") setFields.metadataNotes = body.metadataNotes.trim();

    const newFile = mapFileMeta(body.newVersionFile);
    if (newFile) {
      const currentVersions = Array.isArray(existing.versions) ? existing.versions : [];
      const nextVersion = currentVersions.length + 1;
      setFields.latestFile = newFile;
      await db.collection("datasets").updateOne(
        { _id: oid },
        {
          $set: setFields,
          $push: {
            versions: {
              version: nextVersion,
              fileId: newFile.fileId,
              fileName: newFile.fileName,
              fileSize: newFile.fileSize,
              notes: rStr(body.versionNotes) || `Version ${nextVersion}`,
              uploadedAt: now.toISOString(),
            },
          },
        } as never
      );
    } else {
      await db.collection("datasets").updateOne({ _id: oid }, { $set: setFields });
    }

    return NextResponse.json({ success: true, message: "Dataset updated." });
  } catch (error) {
    console.error("Researcher dataset PATCH error:", error);
    return NextResponse.json({ success: false, message: "Unable to update dataset." }, { status: 500 });
  }
}
