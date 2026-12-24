import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import { assertProjectAccess } from "@/lib/researcher-dashboard";
import {
  mapDocumentList,
  parseKeywords,
  rIsoOrNull,
  rStr,
  rStrOrNull,
} from "@/lib/researcher-utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const client = await clientPromise;
    const db = client.db("sead");

    const access = await assertProjectAccess(db, id, auth.researcher.id);
    if (!access) {
      return NextResponse.json(
        { success: false, message: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const doc = access.project;
    const memberIds = Array.isArray(doc.memberIds)
      ? doc.memberIds
          .map((m) => rStrOrNull(m))
          .filter((m): m is string => Boolean(m && ObjectId.isValid(m)))
      : [];

    const [collaborators, papers, datasets] = await Promise.all([
      memberIds.length > 0
        ? db
            .collection("users")
            .find(
              { _id: { $in: memberIds.map((m) => new ObjectId(m)) } },
              { projection: { fullName: 1, email: 1, role: 1, institution: 1 } }
            )
            .toArray()
        : Promise.resolve([]),
      db
        .collection("papers")
        .find({ projectId: id }, { projection: { title: 1, status: 1, updatedAt: 1 } })
        .sort({ updatedAt: -1 })
        .toArray(),
      db
        .collection("datasets")
        .find({ projectId: id }, { projection: { title: 1, category: 1, visibility: 1 } })
        .sort({ updatedAt: -1 })
        .toArray(),
    ]);

    return NextResponse.json({
      success: true,
      project: {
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
        progress:
          typeof doc.progress === "number"
            ? doc.progress
            : typeof doc.completionPercentage === "number"
            ? doc.completionPercentage
            : 0,
        ownerId: rStrOrNull(doc.ownerId) ?? auth.researcher.id,
        ownerName: rStr(doc.ownerName) || auth.researcher.fullName,
        mentorName: rStrOrNull(doc.mentorName),
        documents: mapDocumentList(doc.documents),
        isOwner: access.isOwner,
        createdAt: rIsoOrNull(doc.createdAt),
        updatedAt: rIsoOrNull(doc.updatedAt) ?? rIsoOrNull(doc.createdAt),
        collaborators: collaborators.map((u) => ({
          id: u._id.toString(),
          fullName: rStr(u.fullName) || rStr(u.email),
          email: rStr(u.email),
          role: rStr(u.role),
          institution: rStrOrNull(u.institution),
        })),
        relatedPapers: papers.map((p) => ({
          id: p._id.toString(),
          title: rStr(p.title),
          status: rStr(p.status),
          updatedAt: rIsoOrNull(p.updatedAt),
        })),
        relatedDatasets: datasets.map((ds) => ({
          id: ds._id.toString(),
          title: rStr(ds.title),
          category: rStr(ds.category),
          visibility: rStr(ds.visibility),
        })),
      },
    });
  } catch (error) {
    console.error("Researcher project detail GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load project details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const client = await clientPromise;
    const db = client.db("sead");

    const access = await assertProjectAccess(db, id, auth.researcher.id);
    if (!access) {
      return NextResponse.json(
        { success: false, message: "Project not found or access denied." },
        { status: 404 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid payload." },
        { status: 400 }
      );
    }

    const setFields: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof body.title === "string" && body.title.trim().length >= 3) {
      setFields.title = body.title.trim();
    }
    if (typeof body.description === "string") setFields.description = body.description.trim();
    if (typeof body.researchProblem === "string") setFields.researchProblem = body.researchProblem.trim();
    if (typeof body.objectives === "string") setFields.objectives = body.objectives.trim();
    if (typeof body.domain === "string" && body.domain.trim()) {
      setFields.domain = body.domain.trim();
      setFields.researchDomain = body.domain.trim();
    }
    if (body.keywords !== undefined) setFields.keywords = parseKeywords(body.keywords);
    if (typeof body.methodology === "string") setFields.methodology = body.methodology.trim();
    if (typeof body.expectedOutcomes === "string") setFields.expectedOutcomes = body.expectedOutcomes.trim();
    if (body.startDate !== undefined) {
      const iso = rIsoOrNull(body.startDate);
      setFields.startDate = iso ? new Date(iso) : null;
    }
    if (body.expectedCompletionDate !== undefined) {
      const iso = rIsoOrNull(body.expectedCompletionDate);
      setFields.expectedCompletionDate = iso ? new Date(iso) : null;
    }
    if (typeof body.progress === "number" && Number.isFinite(body.progress)) {
      const p = Math.max(0, Math.min(100, Math.round(body.progress)));
      setFields.progress = p;
      setFields.completionPercentage = p;
    }
    if (typeof body.status === "string") {
      const allowed = ["Draft", "Active", "Ongoing", "Under Review", "Completed", "Archived"];
      if (allowed.includes(body.status)) {
        setFields.status = body.status;
        if (body.status === "Completed") {
          setFields.progress = 100;
          setFields.completionPercentage = 100;
        }
      }
    }
    if (body.documents !== undefined) {
      setFields.documents = mapDocumentList(body.documents);
    }

    await db
      .collection("projects")
      .updateOne({ _id: new ObjectId(id) }, { $set: setFields });

    return NextResponse.json({
      success: true,
      message: "Project updated successfully.",
    });
  } catch (error) {
    console.error("Researcher project PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update project." },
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
    const client = await clientPromise;
    const db = client.db("sead");

    const access = await assertProjectAccess(db, id, auth.researcher.id);
    if (!access || !access.isOwner) {
      return NextResponse.json(
        { success: false, message: "Only the project owner can archive or delete it." },
        { status: 403 }
      );
    }

    await db
      .collection("projects")
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: { status: "Archived", updatedAt: new Date() } }
      );

    return NextResponse.json({ success: true, message: "Project archived." });
  } catch (error) {
    console.error("Researcher project DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to archive project." },
      { status: 500 }
    );
  }
}
