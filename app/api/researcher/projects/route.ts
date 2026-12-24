import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  isProjectOwner,
  mapDocumentList,
  parseKeywords,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  researcherProjectAccessFilter,
} from "@/lib/researcher-utils";
import type { ResearcherProjectSummary } from "@/lib/researcher-types";

export async function GET(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();
    const statusFilter = (searchParams.get("status") ?? "all").trim().toLowerCase();
    const domainFilter = (searchParams.get("domain") ?? "all").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");

    const docs = await db
      .collection("projects")
      .find(researcherProjectAccessFilter(auth.researcher.id))
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    const items: ResearcherProjectSummary[] = docs
      .map((doc) => {
        const rawProgress =
          typeof doc.progress === "number"
            ? doc.progress
            : typeof doc.completionPercentage === "number"
            ? doc.completionPercentage
            : 0;
        const members = Array.isArray(doc.memberIds) ? doc.memberIds : [];
        return {
          id: doc._id.toString(),
          title: rStr(doc.title) || "Untitled Project",
          description: rStr(doc.description),
          researchProblem: rStr(doc.researchProblem),
          objectives: rStr(doc.objectives),
          domain: rStr(doc.domain) || rStr(doc.researchDomain) || "General Research",
          keywords: parseKeywords(doc.keywords),
          methodology: rStr(doc.methodology),
          expectedOutcomes: rStr(doc.expectedOutcomes),
          startDate: rIsoOrNull(doc.startDate),
          expectedCompletionDate: rIsoOrNull(doc.expectedCompletionDate),
          status: rStr(doc.status) || "Active",
          progress: Math.max(0, Math.min(100, Math.round(rawProgress))),
          ownerId: rStrOrNull(doc.ownerId) ?? auth.researcher.id,
          ownerName: rStr(doc.ownerName) || auth.researcher.fullName,
          collaboratorCount: members.length,
          mentorName: rStrOrNull(doc.mentorName),
          documents: mapDocumentList(doc.documents),
          createdAt: rIsoOrNull(doc.createdAt),
          updatedAt: rIsoOrNull(doc.updatedAt) ?? rIsoOrNull(doc.createdAt),
          isOwner: isProjectOwner(doc, auth.researcher.id),
        };
      })
      .filter((p) => {
        if (statusFilter !== "all" && p.status.toLowerCase() !== statusFilter) return false;
        if (domainFilter !== "all" && p.domain.toLowerCase() !== domainFilter) return false;
        if (query) {
          return (
            p.title.toLowerCase().includes(query) ||
            p.domain.toLowerCase().includes(query) ||
            p.description.toLowerCase().includes(query) ||
            p.keywords.some((k) => k.toLowerCase().includes(query))
          );
        }
        return true;
      });

    return NextResponse.json({ success: true, items, total: items.length });
  } catch (error) {
    console.error("Researcher projects GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load research projects." },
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
      return NextResponse.json(
        { success: false, message: "Invalid request payload." },
        { status: 400 }
      );
    }

    const title = rStr(body.title);
    const description = rStr(body.description);
    const researchProblem = rStr(body.researchProblem);
    const objectives = rStr(body.objectives);
    const domain = rStr(body.domain) || "General Research";
    const keywords = parseKeywords(body.keywords);
    const methodology = rStr(body.methodology);
    const expectedOutcomes = rStr(body.expectedOutcomes);
    const startDate = rIsoOrNull(body.startDate);
    const expectedCompletionDate = rIsoOrNull(body.expectedCompletionDate);
    const status = body.status === "Draft" ? "Draft" : "Active";
    const documents = mapDocumentList(body.documents);

    if (title.length < 3) {
      return NextResponse.json(
        { success: false, message: "Project title must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (description.length < 10) {
      return NextResponse.json(
        { success: false, message: "Provide a meaningful project description." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();
    const ownerOid = new ObjectId(auth.researcher.id);

    const res = await db.collection("projects").insertOne({
      title,
      description,
      researchProblem,
      objectives,
      domain,
      researchDomain: domain,
      keywords,
      methodology,
      expectedOutcomes,
      startDate: startDate ? new Date(startDate) : null,
      expectedCompletionDate: expectedCompletionDate
        ? new Date(expectedCompletionDate)
        : null,
      status,
      progress: 0,
      completionPercentage: 0,
      ownerId: ownerOid,
      creatorId: ownerOid,
      ownerName: auth.researcher.fullName,
      institution: auth.researcher.institution,
      memberIds: [ownerOid],
      documents,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection("notifications").insertOne({
      userId: ownerOid,
      researcherId: ownerOid,
      title: status === "Draft" ? "Research draft saved" : "Research project created",
      message: `"${title}" was saved in ${domain}.`,
      category: "project",
      read: false,
      href: `/researcher/projects/${res.insertedId.toString()}`,
      createdAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: status === "Draft" ? "Project saved as draft." : "Active research project created.",
        id: res.insertedId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Researcher projects POST error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create research project." },
      { status: 500 }
    );
  }
}
