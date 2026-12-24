import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireResearcherApi } from "@/lib/researcher-auth";
import {
  mapDocumentList,
  parseKeywords,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  researcherProjectAccessFilter,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type { ResearcherProfileData, ResearcherPublicationItem } from "@/lib/researcher-types";

export async function GET() {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const client = await clientPromise;
    const db = client.db("sead");
    const oid = new ObjectId(auth.researcher.id);
    const candidates = userIdCandidates(auth.researcher.id);

    const [userDoc, profileDoc, projectsCount, papersCount, pubDocs, datasetsCount, collabCount] =
      await Promise.all([
        db.collection("users").findOne({ _id: oid }, { projection: { passwordHash: 0 } }),
        db.collection("researcher_profiles").findOne({ userId: oid }),
        db.collection("projects").countDocuments(researcherProjectAccessFilter(auth.researcher.id)),
        db.collection("papers").countDocuments({ authorId: { $in: candidates } }),
        db.collection("papers").find({ authorId: { $in: candidates }, status: { $in: ["published", "Published"] } }).sort({ publishedAt: -1 }).toArray(),
        db.collection("datasets").countDocuments({ ownerId: { $in: candidates } }),
        db.collection("team_members").countDocuments({ userId: { $in: candidates } }),
      ]);

    const publications: ResearcherPublicationItem[] = pubDocs.map((p) => ({
      id: p._id.toString(),
      title: rStr(p.title),
      authors: rStr(p.authors) || auth.researcher.fullName,
      journal: rStr(p.journal) || "SEAD Research Repository",
      publicationDate: rIsoOrNull(p.publishedAt) ?? rIsoOrNull(p.updatedAt),
      doi: rStrOrNull(p.doi),
      publicationUrl: rStrOrNull(p.publicationUrl),
      domain: rStr(p.domain) || "General Research",
      projectId: rStrOrNull(p.projectId),
      projectTitle: null,
      fileId: mapDocumentList(p.versions).at(-1)?.fileId ?? rStrOrNull(p.fileId),
      fileName: mapDocumentList(p.versions).at(-1)?.fileName ?? rStrOrNull(p.fileName),
    }));

    const data: ResearcherProfileData = {
      id: auth.researcher.id,
      fullName: rStr(userDoc?.fullName) || auth.researcher.fullName,
      email: rStr(userDoc?.email) || auth.researcher.email,
      phone: rStr(userDoc?.phone),
      institution: rStr(userDoc?.institution),
      department: rStr(profileDoc?.department) || rStr(userDoc?.department),
      qualifications: rStr(profileDoc?.qualifications),
      researchInterests: parseKeywords(profileDoc?.researchInterests ?? userDoc?.researchInterests),
      researchDomains: parseKeywords(profileDoc?.researchDomains),
      orcidId: rStr(profileDoc?.orcidId),
      experience: rStr(profileDoc?.experience),
      biography: rStr(profileDoc?.biography),
      avatarUrl: rStrOrNull(userDoc?.avatarUrl),
      stats: {
        projectsCount,
        papersCount,
        publicationsCount: publications.length,
        datasetsCount,
        collaborationsCount: collabCount,
      },
      publications,
    };

    return NextResponse.json({ success: true, profile: data });
  } catch (error) {
    console.error("Researcher profile GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireResearcherApi();
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ success: false, message: "Invalid payload." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const oid = new ObjectId(auth.researcher.id);
    const now = new Date();

    const userSet: Record<string, unknown> = { updatedAt: now };
    if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
      userSet.fullName = body.fullName.trim();
    }
    if (typeof body.phone === "string") userSet.phone = body.phone.trim();
    if (typeof body.institution === "string") userSet.institution = body.institution.trim();
    if (typeof body.department === "string") userSet.department = body.department.trim();
    if (body.researchInterests !== undefined) {
      userSet.researchInterests = parseKeywords(body.researchInterests);
    }
    if (typeof body.avatarUrl === "string") {
      const url = body.avatarUrl.trim();
      if (url && !/^https?:\/\//i.test(url) && !url.startsWith("/")) {
        return NextResponse.json({ success: false, message: "Invalid avatar URL." }, { status: 400 });
      }
      userSet.avatarUrl = url || null;
    }

    const profileSet: Record<string, unknown> = {
      userId: oid,
      department: rStr(body.department),
      qualifications: rStr(body.qualifications),
      researchInterests: parseKeywords(body.researchInterests),
      researchDomains: parseKeywords(body.researchDomains),
      orcidId: rStr(body.orcidId),
      experience: rStr(body.experience),
      biography: rStr(body.biography),
      updatedAt: now,
    };

    await Promise.all([
      db.collection("users").updateOne({ _id: oid }, { $set: userSet }),
      db.collection("researcher_profiles").updateOne(
        { userId: oid },
        { $set: profileSet },
        { upsert: true }
      ),
    ]);

    return NextResponse.json({ success: true, message: "Profile updated successfully." });
  } catch (error) {
    console.error("Researcher profile PATCH error:", error);
    return NextResponse.json({ success: false, message: "Unable to save profile." }, { status: 500 });
  }
}
