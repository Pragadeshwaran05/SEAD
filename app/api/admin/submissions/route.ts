import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getExistingCollections,
  str,
  strOrNull,
  toIsoOrNull,
} from "@/lib/admin-dashboard";
import type { AdminSubmissionListItem } from "@/lib/admin-types";

function matchesStatusFilter(status: string, filter: string): boolean {
  const s = status.toLowerCase().replace(/[_-]+/g, " ").trim();
  if (filter === "all") return true;
  if (filter === "pending") {
    return (
      s === "submitted" ||
      s === "pending" ||
      s === "under review" ||
      s === "pending approval" ||
      s === "revision requested" ||
      s.includes("pending") ||
      s.includes("review")
    );
  }
  if (filter === "approved") return s === "approved" || s === "published" || s === "completed";
  if (filter === "rejected") return s === "rejected";
  if (filter === "revision") return s.includes("revision");
  return s === filter;
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdminApi();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const statusFilter = (searchParams.get("status") ?? "all").trim().toLowerCase();
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();

    const client = await clientPromise;
    const db = client.db("sead");
    const existing = await getExistingCollections(db);

    const items: AdminSubmissionListItem[] = [];
    const userIds = new Set<string>();
    const rawUserIdMap = new Map<string, string>();
    const paperLinkedSubIds = new Set<string>();

    if (existing.has("papers")) {
      const papers = await db
        .collection("papers")
        .find({})
        .sort({ submittedAt: -1, createdAt: -1 })
        .limit(150)
        .toArray();

      for (const p of papers) {
        const linked = strOrNull(p.submissionId);
        if (linked) paperLinkedSubIds.add(linked);
        const id = p._id.toString();
        const authorId = strOrNull(p.authorId);
        if (authorId && ObjectId.isValid(authorId)) {
          userIds.add(authorId);
          rawUserIdMap.set(`paper:${id}`, authorId);
        }
        items.push({
          id,
          source: "paper",
          sourceLabel: "Research Paper",
          referenceId: strOrNull(p.referenceId),
          title: str(p.title) || "Untitled Research Paper",
          domain: str(p.domain) || "General Research",
          projectType: "Research Paper",
          status: str(p.status) || "submitted",
          submitterName: strOrNull(p.authors),
          submitterEmail: strOrNull(p.authorEmail),
          institution: strOrNull(p.institution),
          submittedAt: toIsoOrNull(p.submittedAt) ?? toIsoOrNull(p.createdAt),
          updatedAt: toIsoOrNull(p.updatedAt) ?? toIsoOrNull(p.createdAt),
          reviewedAt: toIsoOrNull(p.reviewedAt),
          reviewComments: strOrNull(p.reviewComments),
          hasDocument: Boolean(strOrNull(p.fileUrl) || strOrNull(p.fileId)),
        });
      }
    }

    if (existing.has("research_submissions")) {
      const subs = await db
        .collection("research_submissions")
        .find({ status: { $ne: "draft" } })
        .sort({ submittedAt: -1, createdAt: -1 })
        .limit(150)
        .toArray();

      for (const s of subs) {
        const id = s._id.toString();
        if (paperLinkedSubIds.has(id)) continue;
        const sid = strOrNull(s.studentId);
        if (sid && ObjectId.isValid(sid)) {
          userIds.add(sid);
          rawUserIdMap.set(`research_submission:${id}`, sid);
        }
        const docsObj = (s.documents ?? {}) as Record<string, unknown>;
        items.push({
          id,
          source: "research_submission",
          sourceLabel: str(s.projectType) || "Research Proposal",
          referenceId: strOrNull(s.referenceId),
          title: str(s.projectTitle) || "Untitled Research Proposal",
          domain: str(s.researchDomain) || "General Research",
          projectType: strOrNull(s.projectType),
          status: str(s.status) || "submitted",
          submitterName: null,
          submitterEmail: null,
          institution: null,
          submittedAt: toIsoOrNull(s.submittedAt) ?? toIsoOrNull(s.createdAt),
          updatedAt: toIsoOrNull(s.updatedAt) ?? toIsoOrNull(s.createdAt),
          reviewedAt: toIsoOrNull(s.reviewedAt),
          reviewComments: strOrNull(s.reviewComments),
          hasDocument: Boolean(
            docsObj.proposalPdf ||
              (Array.isArray(docsObj.supportingFiles) && docsObj.supportingFiles.length > 0)
          ),
        });
      }
    }

    if (existing.has("projects")) {
      const projects = await db
        .collection("projects")
        .find({})
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(150)
        .toArray();

      for (const pr of projects) {
        const id = pr._id.toString();
        const oid = strOrNull(pr.ownerId) ?? strOrNull(pr.studentId);
        if (oid && ObjectId.isValid(oid)) {
          userIds.add(oid);
          rawUserIdMap.set(`project:${id}`, oid);
        }
        items.push({
          id,
          source: "project",
          sourceLabel: "Research Project",
          referenceId: strOrNull(pr.referenceId),
          title: str(pr.title) || "Untitled Project",
          domain: str(pr.domain) || str(pr.researchDomain) || "General Research",
          projectType: "Research Project",
          status: str(pr.status) || "Ongoing",
          submitterName: strOrNull(pr.ownerName),
          submitterEmail: null,
          institution: strOrNull(pr.institution),
          submittedAt: toIsoOrNull(pr.createdAt),
          updatedAt: toIsoOrNull(pr.updatedAt) ?? toIsoOrNull(pr.createdAt),
          reviewedAt: toIsoOrNull(pr.reviewedAt),
          reviewComments: strOrNull(pr.reviewComments),
          hasDocument: false,
        });
      }
    }

    if (userIds.size > 0 && existing.has("users")) {
      const users = await db
        .collection("users")
        .find(
          { _id: { $in: Array.from(userIds).map((id) => new ObjectId(id)) } },
          { projection: { fullName: 1, email: 1, institution: 1 } }
        )
        .toArray();
      const userMap = new Map(
        users.map((u) => [
          u._id.toString(),
          {
            fullName: str(u.fullName),
            email: str(u.email),
            institution: strOrNull(u.institution),
          },
        ])
      );

      for (const item of items) {
        const uid = rawUserIdMap.get(`${item.source}:${item.id}`);
        if (!uid) continue;
        const u = userMap.get(uid);
        if (!u) continue;
        if (!item.submitterName) item.submitterName = u.fullName || u.email || null;
        if (!item.submitterEmail) item.submitterEmail = u.email || null;
        if (!item.institution) item.institution = u.institution;
      }
    }

    const filtered = items
      .filter((item) => matchesStatusFilter(item.status, statusFilter))
      .filter((item) => {
        if (!query) return true;
        return (
          item.title.toLowerCase().includes(query) ||
          item.domain.toLowerCase().includes(query) ||
          (item.submitterName ?? "").toLowerCase().includes(query) ||
          (item.referenceId ?? "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return tb - ta;
      });

    return NextResponse.json({
      success: true,
      items: filtered,
      total: filtered.length,
    });
  } catch (error) {
    console.error("Admin submissions GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load submissions." },
      { status: 500 }
    );
  }
}
