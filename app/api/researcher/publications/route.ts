import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  mapDocumentList,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type { ResearcherPublicationItem } from "@/lib/researcher-types";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    const domain = (searchParams.get("domain") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const candidates = userIdCandidates(auth.researcher.id);

    // Strictly return only verified Published papers linked to the authenticated researcher
    const [docs, projectDocs] = await Promise.all([
      db
        .collection("papers")
        .find({
          status: { $in: ["published", "Published"] },
          $or: [
            { authorId: { $in: candidates } },
            { ownerId: { $in: candidates } },
            { researcherId: { $in: candidates } },
          ],
        })
        .sort({ publishedAt: -1, updatedAt: -1 })
        .toArray(),
      db.collection("projects").find({}, { projection: { title: 1 } }).toArray(),
    ]);

    const projMap = new Map(projectDocs.map((p) => [p._id.toString(), rStr(p.title)]));

    const items: ResearcherPublicationItem[] = docs
      .map((d) => {
        const pid = rStrOrNull(d.projectId);
        const latestVer = mapDocumentList(d.versions).at(-1) ?? null;
        return {
          id: d._id.toString(),
          title: rStr(d.title) || "Untitled Publication",
          authors: rStr(d.authors) || auth.researcher.fullName,
          journal: rStr(d.journal) || "SEAD Research Repository",
          publicationDate: rIsoOrNull(d.publishedAt) ?? rIsoOrNull(d.updatedAt),
          doi: rStrOrNull(d.doi),
          publicationUrl: rStrOrNull(d.publicationUrl),
          domain: rStr(d.domain) || "General Research",
          projectId: pid,
          projectTitle: pid ? projMap.get(pid) ?? null : null,
          fileId: latestVer?.fileId ?? rStrOrNull(d.fileId),
          fileName: latestVer?.fileName ?? rStrOrNull(d.fileName),
        };
      })
      .filter((pub) => {
        if (domain !== "all" && pub.domain.toLowerCase() !== domain) return false;
        if (query) {
          return (
            pub.title.toLowerCase().includes(query) ||
            pub.authors.toLowerCase().includes(query) ||
            pub.journal.toLowerCase().includes(query) ||
            (pub.doi ?? "").toLowerCase().includes(query)
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Researcher publications GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load publications." },
      { status: 500 }
    );
  }
}
