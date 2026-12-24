import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  mapFileMeta,
  parseKeywords,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type { ResearcherDatasetItem, ResearcherDatasetVersion } from "@/lib/researcher-types";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    const category = (searchParams.get("category") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const [docs, projectDocs] = await Promise.all([
      db
        .collection("datasets")
        .find({
          $or: [
            { ownerId: { $in: candidates } },
            { sharedWithIds: { $in: candidates } },
            { visibility: "public" },
          ],
        })
        .sort({ updatedAt: -1, createdAt: -1 })
        .toArray(),
      db.collection("projects").find({}, { projection: { title: 1 } }).toArray(),
    ]);

    const projMap = new Map(projectDocs.map((p) => [p._id.toString(), rStr(p.title)]));

    const items: ResearcherDatasetItem[] = docs
      .map((d) => {
        const ownerId = rStrOrNull(d.ownerId) ?? "";
        const pid = rStrOrNull(d.projectId);
        const versions: ResearcherDatasetVersion[] = Array.isArray(d.versions)
          ? d.versions
              .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
              .map((v, i) => ({
                version: typeof v.version === "number" ? v.version : i + 1,
                fileId: rStr(v.fileId),
                fileName: rStr(v.fileName) || "dataset",
                fileSize: typeof v.fileSize === "number" ? v.fileSize : 0,
                notes: rStrOrNull(v.notes),
                uploadedAt: rIsoOrNull(v.uploadedAt) ?? new Date().toISOString(),
              }))
          : [];
        return {
          id: d._id.toString(),
          title: rStr(d.title) || "Untitled Dataset",
          description: rStr(d.description),
          category: rStr(d.category) || "General",
          keywords: parseKeywords(d.keywords),
          metadataNotes: rStr(d.metadataNotes),
          projectId: pid,
          projectTitle: pid ? projMap.get(pid) ?? null : null,
          visibility: (d.visibility === "public" ? "public" : "restricted") as "public" | "restricted",
          ownerId,
          ownerName: rStr(d.ownerName) || "Researcher",
          isOwner: ownerId === auth.researcher.id,
          currentVersion: versions.length > 0 ? versions[versions.length - 1].version : 0,
          versions,
          latestFile: mapFileMeta(d.latestFile),
          createdAt: rIsoOrNull(d.createdAt),
          updatedAt: rIsoOrNull(d.updatedAt) ?? rIsoOrNull(d.createdAt),
        };
      })
      .filter((ds) => {
        if (category !== "all" && ds.category.toLowerCase() !== category) return false;
        if (query) {
          return (
            ds.title.toLowerCase().includes(query) ||
            ds.description.toLowerCase().includes(query) ||
            ds.keywords.some((k) => k.toLowerCase().includes(query))
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Researcher datasets GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load datasets." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const title = rStr(body.title);
    const description = rStr(body.description);
    const category = rStr(body.category) || "Tabular / CSV";
    const keywords = parseKeywords(body.keywords);
    const metadataNotes = rStr(body.metadataNotes);
    const projectId = rStrOrNull(body.projectId);
    const visibility = body.visibility === "public" ? "public" : "restricted";
    const latestFile = mapFileMeta(body.file);

    if (title.length < 3) {
      return NextResponse.json({ success: false, message: "Dataset title is required." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();
    const ownerOid = new ObjectId(auth.researcher.id);

    const versions: ResearcherDatasetVersion[] = latestFile
      ? [
          {
            version: 1,
            fileId: latestFile.fileId,
            fileName: latestFile.fileName,
            fileSize: latestFile.fileSize,
            notes: "Initial dataset release",
            uploadedAt: now.toISOString(),
          },
        ]
      : [];

    const res = await db.collection("datasets").insertOne({
      title,
      description,
      category,
      keywords,
      metadataNotes,
      projectId,
      visibility,
      ownerId: ownerOid,
      ownerName: auth.researcher.fullName,
      sharedWithIds: [],
      versions,
      latestFile,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      { success: true, message: "Dataset created.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Researcher datasets POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to create dataset." }, { status: 500 });
  }
}
