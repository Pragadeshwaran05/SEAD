import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  mapFileMeta,
  parseKeywords,
  rObjId,
  rStr,
  rStrOrNull,
  userIdCandidates,
} from "@/lib/researcher-utils";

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
      return NextResponse.json({ success: false, message: "Invalid paper ID." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const existing = await db.collection("papers").findOne({
      _id: oid,
      $or: [
        { authorId: { $in: candidates } },
        { ownerId: { $in: candidates } },
        { researcherId: { $in: candidates } },
      ],
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Paper not found or access denied." }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const now = new Date();
    const setFields: Record<string, unknown> = { updatedAt: now };
    if (typeof body.title === "string" && body.title.trim().length >= 3) {
      setFields.title = body.title.trim();
    }
    if (typeof body.abstract === "string") setFields.abstract = body.abstract.trim();
    if (body.keywords !== undefined) setFields.keywords = parseKeywords(body.keywords);
    if (typeof body.domain === "string" && body.domain.trim()) setFields.domain = body.domain.trim();
    if (typeof body.authors === "string" && body.authors.trim()) setFields.authors = body.authors.trim();
    if (typeof body.references === "string") setFields.references = body.references.trim();
    if (body.projectId !== undefined) setFields.projectId = rStrOrNull(body.projectId);

    // Optional new revised PDF version
    const newFile = mapFileMeta(body.newVersionFile);
    if (newFile) {
      const currentVersions = Array.isArray(existing.versions) ? existing.versions : [];
      const nextVersion = currentVersions.length + 1;
      const versionEntry = {
        version: nextVersion,
        fileId: newFile.fileId,
        fileName: newFile.fileName,
        fileSize: newFile.fileSize,
        notes: rStr(body.versionNotes) || `Revised manuscript v${nextVersion}`,
        uploadedAt: now.toISOString(),
      };
      setFields.latestFile = newFile;
      setFields.fileId = newFile.fileId;
      setFields.fileName = newFile.fileName;

      await db.collection("papers").updateOne(
        { _id: oid },
        {
          $set: setFields,
          $push: { versions: versionEntry },
        } as never
      );
    } else {
      await db.collection("papers").updateOne({ _id: oid }, { $set: setFields });
    }

    return NextResponse.json({
      success: true,
      message: newFile ? "Revised paper version uploaded." : "Paper metadata updated.",
    });
  } catch (error) {
    console.error("Researcher paper PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update paper." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const oid = rObjId(id);
    if (!oid) {
      return NextResponse.json({ success: false, message: "Invalid paper ID." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await db.collection("papers").findOne({
      _id: oid,
      authorId: { $in: [new ObjectId(auth.researcher.id), auth.researcher.id] },
    });

    if (!existing) {
      return NextResponse.json({ success: false, message: "Paper not found." }, { status: 404 });
    }
    if (rStr(existing.status).toLowerCase() !== "draft") {
      return NextResponse.json(
        { success: false, message: "Only draft papers can be deleted." },
        { status: 400 }
      );
    }

    await db.collection("papers").deleteOne({ _id: oid });
    return NextResponse.json({ success: true, message: "Draft paper deleted." });
  } catch (error) {
    console.error("Researcher paper DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete paper." },
      { status: 500 }
    );
  }
}
