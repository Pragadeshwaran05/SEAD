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
import type { ResearcherPaperItem, ResearcherPaperVersion } from "@/lib/researcher-types";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    const statusFilter = (searchParams.get("status") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    const [docs, projectDocs] = await Promise.all([
      db
        .collection("papers")
        .find({
          $or: [
            { authorId: { $in: candidates } },
            { ownerId: { $in: candidates } },
            { researcherId: { $in: candidates } },
          ],
        })
        .sort({ updatedAt: -1, createdAt: -1 })
        .toArray(),
      db
        .collection("projects")
        .find({ $or: [{ ownerId: { $in: candidates } }, { memberIds: { $in: candidates } }] }, { projection: { title: 1 } })
        .toArray(),
    ]);

    const projectMap = new Map(projectDocs.map((p) => [p._id.toString(), rStr(p.title)]));

    const items: ResearcherPaperItem[] = docs
      .map((d) => {
        const pid = rStrOrNull(d.projectId);
        const versions: ResearcherPaperVersion[] = Array.isArray(d.versions)
          ? d.versions
              .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
              .map((v, idx) => ({
                version: typeof v.version === "number" ? v.version : idx + 1,
                fileId: rStr(v.fileId),
                fileName: rStr(v.fileName) || "manuscript.pdf",
                fileSize: typeof v.fileSize === "number" ? v.fileSize : 0,
                notes: rStrOrNull(v.notes),
                uploadedAt: rIsoOrNull(v.uploadedAt) ?? new Date().toISOString(),
              }))
          : [];
        return {
          id: d._id.toString(),
          title: rStr(d.title) || "Untitled Paper",
          abstract: rStr(d.abstract),
          keywords: parseKeywords(d.keywords),
          domain: rStr(d.domain) || "General Research",
          authors: rStr(d.authors) || auth.researcher.fullName,
          references: rStr(d.references),
          projectId: pid,
          projectTitle: pid ? projectMap.get(pid) ?? null : null,
          status: rStr(d.status) || "Draft",
          submissionId: rStrOrNull(d.submissionId),
          journal: rStrOrNull(d.journal),
          doi: rStrOrNull(d.doi),
          publicationUrl: rStrOrNull(d.publicationUrl),
          currentVersion: versions.length > 0 ? versions[versions.length - 1].version : 0,
          versions,
          latestFile: mapFileMeta(d.latestFile),
          submittedAt: rIsoOrNull(d.submittedAt),
          publishedAt: rIsoOrNull(d.publishedAt),
          updatedAt: rIsoOrNull(d.updatedAt) ?? rIsoOrNull(d.createdAt),
          createdAt: rIsoOrNull(d.createdAt),
        };
      })
      .filter((item) => {
        if (statusFilter !== "all" && item.status.toLowerCase() !== statusFilter) return false;
        if (query) {
          return (
            item.title.toLowerCase().includes(query) ||
            item.domain.toLowerCase().includes(query) ||
            item.authors.toLowerCase().includes(query)
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Researcher papers GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load research papers." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const title = rStr(body.title);
    const abstract = rStr(body.abstract);
    const keywords = parseKeywords(body.keywords);
    const domain = rStr(body.domain) || "General Research";
    const authors = rStr(body.authors) || auth.researcher.fullName;
    const references = rStr(body.references);
    const projectId = rStrOrNull(body.projectId);
    const latestFile = mapFileMeta(body.file);

    if (title.length < 3 || abstract.length < 15) {
      return NextResponse.json(
        { success: false, message: "Provide a valid paper title and abstract (min 15 chars)." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();
    const ownerOid = new ObjectId(auth.researcher.id);

    const versions: ResearcherPaperVersion[] = latestFile
      ? [
          {
            version: 1,
            fileId: latestFile.fileId,
            fileName: latestFile.fileName,
            fileSize: latestFile.fileSize,
            notes: "Initial manuscript upload",
            uploadedAt: now.toISOString(),
          },
        ]
      : [];

    // Always start as Draft — never auto-publish without approved workflow
    const res = await db.collection("papers").insertOne({
      title,
      abstract,
      keywords,
      domain,
      authors,
      references,
      projectId,
      authorId: ownerOid,
      ownerId: ownerOid,
      researcherId: ownerOid,
      institution: auth.researcher.institution,
      status: "Draft",
      versions,
      latestFile,
      fileId: latestFile?.fileId ?? null,
      fileName: latestFile?.fileName ?? null,
      submittedAt: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      { success: true, message: "Paper saved as draft.", id: res.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Researcher papers POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save paper." },
      { status: 500 }
    );
  }
}
