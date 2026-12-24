import { ObjectId, type Db, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { ensureResearcherIndexes } from "@/lib/researcher-indexes";
import {
  isProjectOwner,
  mapDocumentList,
  parseKeywords,
  rIsoOrNull,
  rStr,
  rStrOrNull,
  researcherProjectAccessFilter,
  userIdCandidates,
} from "@/lib/researcher-utils";
import type {
  AuthenticatedResearcher,
  ContributionPoint,
  MonthlyPaperTrendPoint,
  ProjectProgressPoint,
  PublicationStatusSlice,
  ResearcherActivityItem,
  ResearcherDashboardData,
  ResearcherDeadlineItem,
  ResearcherNotificationItem,
  ResearcherProjectSummary,
  ResearcherPublicationItem,
} from "@/lib/researcher-types";

async function getExistingCollections(db: Db): Promise<Set<string>> {
  const list = await db.listCollections({}, { nameOnly: true }).toArray();
  return new Set(list.map((c) => c.name));
}

export async function getResearcherNotifications(
  db: Db,
  existing: Set<string>,
  userId: string,
  limit = 10
): Promise<{ items: ResearcherNotificationItem[]; unreadCount: number }> {
  if (!existing.has("notifications")) {
    return { items: [], unreadCount: 0 };
  }
  const candidates = userIdCandidates(userId);
  const docs = await db
    .collection("notifications")
    .find({
      $or: [
        { userId: { $in: candidates } },
        { researcherId: { $in: candidates } },
        { recipientId: { $in: candidates } },
      ],
    })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  const items: ResearcherNotificationItem[] = docs.map((d) => ({
    id: d._id.toString(),
    title: rStr(d.title) || "Notification",
    message: rStr(d.message) || rStr(d.description) || "Update in SEAD.",
    category: rStr(d.category) || "research",
    read: d.read === true || d.isRead === true,
    createdAt: rIsoOrNull(d.createdAt),
    href: rStrOrNull(d.href),
  }));

  return {
    items,
    unreadCount: items.filter((n) => !n.read).length,
  };
}

export async function getResearcherDashboardData(
  researcher: AuthenticatedResearcher
): Promise<ResearcherDashboardData> {
  const client = await clientPromise;
  const db = client.db("sead");
  await ensureResearcherIndexes(db);

  const existing = await getExistingCollections(db);
  const candidates = userIdCandidates(researcher.id);
  const projectFilter = researcherProjectAccessFilter(researcher.id);

  const [
    projectDocs,
    paperDocs,
    submissionDocs,
    datasetCount,
    teamMemberDocs,
    meetingDocs,
    notifResult,
  ] = await Promise.all([
    existing.has("projects")
      ? db
          .collection("projects")
          .find(projectFilter)
          .sort({ updatedAt: -1, createdAt: -1 })
          .toArray()
      : Promise.resolve([]),
    existing.has("papers")
      ? db
          .collection("papers")
          .find({
            $or: [
              { authorId: { $in: candidates } },
              { ownerId: { $in: candidates } },
              { researcherId: { $in: candidates } },
            ],
          })
          .sort({ updatedAt: -1, createdAt: -1 })
          .toArray()
      : Promise.resolve([]),
    existing.has("research_submissions")
      ? db
          .collection("research_submissions")
          .find({
            $or: [
              { researcherId: { $in: candidates } },
              { studentId: { $in: candidates } },
              { authorId: { $in: candidates } },
            ],
          })
          .sort({ updatedAt: -1, createdAt: -1 })
          .toArray()
      : Promise.resolve([]),
    existing.has("datasets")
      ? db
          .collection("datasets")
          .countDocuments({
            $or: [{ ownerId: { $in: candidates } }, { sharedWithIds: { $in: candidates } }],
          })
      : Promise.resolve(0),
    existing.has("team_members")
      ? db
          .collection("team_members")
          .find({
            $or: [{ userId: { $in: candidates } }, { email: researcher.email.toLowerCase() }],
          })
          .toArray()
      : Promise.resolve([]),
    existing.has("mentor_meetings")
      ? db
          .collection("mentor_meetings")
          .find({ researcherId: { $in: candidates } })
          .sort({ date: 1 })
          .limit(10)
          .toArray()
      : Promise.resolve([]),
    getResearcherNotifications(db, existing, researcher.id, 8),
  ]);

  // Project KPIs & summaries
  const mappedProjects: ResearcherProjectSummary[] = projectDocs.map((doc) => {
    const rawProgress =
      typeof doc.progress === "number"
        ? doc.progress
        : typeof doc.completionPercentage === "number"
        ? doc.completionPercentage
        : 0;
    const clampedProgress = Math.max(0, Math.min(100, Math.round(rawProgress)));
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
      progress: clampedProgress,
      ownerId: rStrOrNull(doc.ownerId) ?? researcher.id,
      ownerName: rStr(doc.ownerName) || researcher.fullName,
      collaboratorCount: members.length,
      mentorName: rStrOrNull(doc.mentorName),
      documents: mapDocumentList(doc.documents),
      createdAt: rIsoOrNull(doc.createdAt),
      updatedAt: rIsoOrNull(doc.updatedAt) ?? rIsoOrNull(doc.createdAt),
      isOwner: isProjectOwner(doc, researcher.id),
    };
  });

  const activeProjects = mappedProjects.filter((p) => {
    const s = p.status.toLowerCase();
    return s === "active" || s === "ongoing" || s === "in progress";
  });
  const completedProjects = mappedProjects.filter(
    (p) => p.status.toLowerCase() === "completed"
  );

  // Paper & publication counts
  const submittedPapers = paperDocs.filter(
    (p) => rStr(p.status).toLowerCase() !== "draft"
  );
  const publishedPaperDocs = paperDocs.filter(
    (p) => rStr(p.status).toLowerCase() === "published"
  );
  const pendingReviewDocs = [
    ...paperDocs.filter((p) => {
      const s = rStr(p.status).toLowerCase();
      return (
        s === "submitted" ||
        s === "under initial review" ||
        s === "under peer review" ||
        s === "under_review" ||
        s === "revision required" ||
        s === "revision_requested" ||
        s === "resubmitted"
      );
    }),
    ...submissionDocs.filter((sub) => {
      const s = rStr(sub.status).toLowerCase();
      const linkedPaperId = rStrOrNull(sub.paperId);
      if (linkedPaperId && paperDocs.some((p) => p._id.toString() === linkedPaperId)) {
        return false;
      }
      return (
        s === "submitted" ||
        s === "under initial review" ||
        s === "under peer review" ||
        s === "under_review" ||
        s === "revision required" ||
        s === "revision_requested" ||
        s === "resubmitted"
      );
    }),
  ];

  // Chart 1 – Research Project Progress Chart
  const projectProgressChart: ProjectProgressPoint[] = mappedProjects
    .filter((p) => p.status.toLowerCase() !== "archived")
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      title: p.title,
      shortTitle: p.title.length > 20 ? `${p.title.slice(0, 18)}…` : p.title,
      progress: p.progress,
      status: p.status,
    }));

  // Chart 2 – Monthly Paper Submission Trend (Last 6 months)
  const now = new Date();
  const monthlyBuckets: MonthlyPaperTrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthlyBuckets.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-US", { month: "short" }),
      submitted: 0,
      published: 0,
    });
  }
  const bucketMap = new Map(monthlyBuckets.map((b) => [b.key, b]));

  for (const p of paperDocs) {
    const statusLower = rStr(p.status).toLowerCase();
    if (statusLower !== "draft") {
      const subIso = rIsoOrNull(p.submittedAt) ?? rIsoOrNull(p.createdAt);
      if (subIso) {
        const d = new Date(subIso);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.submitted += 1;
      }
    }
    if (statusLower === "published") {
      const pubIso = rIsoOrNull(p.publishedAt) ?? rIsoOrNull(p.updatedAt);
      if (pubIso) {
        const d = new Date(pubIso);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const bucket = bucketMap.get(key);
        if (bucket) bucket.published += 1;
      }
    }
  }

  // Chart 3 – Publication Status Distribution
  const pubStatusCounts = {
    Draft: 0,
    "Under Review": 0,
    "Revision Required": 0,
    Published: 0,
    Rejected: 0,
  };
  for (const p of paperDocs) {
    const s = rStr(p.status).toLowerCase();
    if (s === "draft") pubStatusCounts.Draft += 1;
    else if (s === "published") pubStatusCounts.Published += 1;
    else if (s.includes("reject")) pubStatusCounts.Rejected += 1;
    else if (s.includes("revision")) pubStatusCounts["Revision Required"] += 1;
    else pubStatusCounts["Under Review"] += 1;
  }
  const publicationStatusDistribution: PublicationStatusSlice[] = [
    { status: "Draft", count: pubStatusCounts.Draft, color: "#8FA5AA" },
    { status: "Under Review", count: pubStatusCounts["Under Review"], color: "#34A0A4" },
    { status: "Revision Required", count: pubStatusCounts["Revision Required"], color: "#E5A52E" },
    { status: "Published", count: pubStatusCounts.Published, color: "#087F83" },
    { status: "Rejected", count: pubStatusCounts.Rejected, color: "#DC5A5A" },
  ];

  // Chart 4 – Research Contribution Chart
  const collabCount = new Set(teamMemberDocs.map((m) => rStrOrNull(m.teamId)).filter(Boolean)).size;
  const contributionChart: ContributionPoint[] = [
    { metric: "Projects", count: mappedProjects.length, color: "#087F83" },
    { metric: "Papers", count: paperDocs.length, color: "#202B2F" },
    { metric: "Published", count: publishedPaperDocs.length, color: "#15996B" },
    { metric: "Datasets", count: datasetCount, color: "#E5A52E" },
    { metric: "Teams", count: collabCount, color: "#34A0A4" },
  ];

  // Recent activities derived strictly from real documents
  const activities: ResearcherActivityItem[] = [];
  for (const p of mappedProjects.slice(0, 5)) {
    if (p.updatedAt) {
      activities.push({
        id: `proj-${p.id}`,
        type: "project",
        title: `Project ${p.status}`,
        description: p.title,
        timestamp: p.updatedAt,
        href: `/researcher/projects/${p.id}`,
      });
    }
  }
  for (const paper of paperDocs.slice(0, 5)) {
    const ts = rIsoOrNull(paper.updatedAt) ?? rIsoOrNull(paper.createdAt);
    if (ts) {
      activities.push({
        id: `paper-${paper._id.toString()}`,
        type: "paper",
        title: `Paper: ${rStr(paper.status) || "Draft"}`,
        description: rStr(paper.title) || "Untitled Paper",
        timestamp: ts,
        href: "/researcher/papers",
      });
    }
  }
  activities.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  // Upcoming deadlines from real projects and scheduled mentor meetings
  const deadlines: ResearcherDeadlineItem[] = [];
  const todayMs = Date.now() - 86400000;
  for (const p of activeProjects) {
    if (p.expectedCompletionDate) {
      const dt = new Date(p.expectedCompletionDate).getTime();
      if (!Number.isNaN(dt) && dt >= todayMs) {
        deadlines.push({
          id: `dl-proj-${p.id}`,
          title: p.title,
          kind: "Project",
          dueDate: p.expectedCompletionDate,
          status: p.status,
          href: `/researcher/projects/${p.id}`,
        });
      }
    }
  }
  for (const m of meetingDocs) {
    const dateStr = rStr(m.date);
    if (dateStr) {
      const dt = new Date(dateStr).getTime();
      if (!Number.isNaN(dt) && dt >= todayMs) {
        deadlines.push({
          id: `dl-meet-${m._id.toString()}`,
          title: rStr(m.title) || "Mentor Meeting",
          kind: "Meeting",
          dueDate: new Date(dateStr).toISOString(),
          status: rStr(m.status) || "Scheduled",
          href: "/researcher/mentor",
        });
      }
    }
  }
  deadlines.sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  // Recent Publications (only verified Published status)
  const projectTitleMap = new Map(mappedProjects.map((p) => [p.id, p.title]));
  const recentPublications: ResearcherPublicationItem[] = publishedPaperDocs
    .slice(0, 5)
    .map((p) => {
      const pid = rStrOrNull(p.projectId);
      const latestFile = mapDocumentList(p.versions).at(-1) ?? null;
      return {
        id: p._id.toString(),
        title: rStr(p.title) || "Untitled Publication",
        authors: rStr(p.authors) || researcher.fullName,
        journal: rStr(p.journal) || "SEAD Research Repository",
        publicationDate: rIsoOrNull(p.publishedAt) ?? rIsoOrNull(p.updatedAt),
        doi: rStrOrNull(p.doi),
        publicationUrl: rStrOrNull(p.publicationUrl),
        domain: rStr(p.domain) || "General Research",
        projectId: pid,
        projectTitle: pid ? projectTitleMap.get(pid) ?? null : null,
        fileId: latestFile?.fileId ?? rStrOrNull(p.fileId),
        fileName: latestFile?.fileName ?? rStrOrNull(p.fileName),
      };
    });

  return {
    researcher,
    syncedAt: new Date().toISOString(),
    stats: {
      totalProjects: mappedProjects.length,
      activeProjects: activeProjects.length,
      completedProjects: completedProjects.length,
      papersSubmitted: submittedPapers.length,
      publishedPapers: publishedPaperDocs.length,
      pendingReviews: pendingReviewDocs.length,
      collaborations: collabCount,
    },
    projectProgressChart,
    monthlySubmissionTrend: monthlyBuckets,
    publicationStatusDistribution,
    contributionChart,
    recentActivities: activities.slice(0, 6),
    upcomingDeadlines: deadlines.slice(0, 5),
    recentNotifications: notifResult.items,
    unreadNotificationsCount: notifResult.unreadCount,
    activeProjects: activeProjects.slice(0, 5),
    recentPublications,
  };
}

export async function assertProjectAccess(
  db: Db,
  projectId: string,
  userId: string
): Promise<{ project: Document; isOwner: boolean } | null> {
  if (!ObjectId.isValid(projectId)) return null;
  const oid = new ObjectId(projectId);
  const candidates = userIdCandidates(userId);
  const project = await db.collection("projects").findOne({
    _id: oid,
    $or: [
      { ownerId: { $in: candidates } },
      { creatorId: { $in: candidates } },
      { studentId: { $in: candidates } },
      { userId: { $in: candidates } },
      { memberIds: { $in: candidates } },
    ],
  });
  if (!project) return null;
  return { project, isOwner: isProjectOwner(project, userId) };
}
