import { ObjectId, type Db, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { ensureAdminIndexes } from "@/lib/admin-indexes";
import {
  ROLE_LABELS,
  type AdminActivityItem,
  type AdminActivityType,
  type AdminDashboardData,
  type AdminNotificationItem,
  type AdminReportsData,
  type ApprovalBucket,
  type ApprovalStatusChartItem,
  type AuthenticatedAdmin,
  type DomainCategory,
  type DomainDistributionItem,
  type InstitutionActivityItem,
  type KpiStat,
  type PendingApprovalItem,
  type ProjectChartStatusBucket,
  type ProjectChartStatusItem,
  type ProjectStatusBucket,
  type ProjectStatusItem,
  type SubmissionTrendPoint,
  type TrendRange,
  type UserDistributionItem,
} from "@/lib/admin-types";

/* ---------- Palette & Metadata for Charts ---------- */
const USER_DISTRIBUTION_META: ReadonlyArray<{
  role: string;
  label: string;
  color: string;
}> = [
  { role: "student", label: "Students", color: "#087F83" },
  { role: "faculty", label: "Faculty", color: "#202B2F" },
  { role: "researcher", label: "Researchers", color: "#E5A52E" },
  { role: "mentor", label: "Mentors", color: "#34A0A4" },
  { role: "industry_expert", label: "Industry Experts", color: "#536166" },
  { role: "college", label: "Colleges", color: "#76B8B3" },
];

const PROJECT_CHART_META: ReadonlyArray<{
  status: ProjectChartStatusBucket;
  color: string;
}> = [
  { status: "Active", color: "#087F83" },
  { status: "Pending Approval", color: "#E5A52E" },
  { status: "Completed", color: "#15996B" },
  { status: "Rejected", color: "#DC5A5A" },
];

const PROJECT_STATUS_META: ReadonlyArray<{
  status: ProjectStatusBucket;
  color: string;
}> = [
  { status: "Ongoing", color: "#087F83" },
  { status: "Completed", color: "#15996B" },
  { status: "Under Review", color: "#E5A52E" },
  { status: "On Hold", color: "#6F6AF8" },
  { status: "Rejected", color: "#DC5A5A" },
];

const APPROVAL_STATUS_META: ReadonlyArray<{
  status: ApprovalBucket;
  color: string;
}> = [
  { status: "Approved", color: "#087F83" },
  { status: "Pending", color: "#E5A52E" },
  { status: "Under Review", color: "#34A0A4" },
  { status: "Revision Required", color: "#D98A2B" },
  { status: "Rejected", color: "#DC5A5A" },
];

const DOMAIN_META: ReadonlyArray<{
  domain: DomainCategory;
  color: string;
}> = [
  { domain: "Artificial Intelligence", color: "#087F83" },
  { domain: "Healthcare", color: "#15996B" },
  { domain: "Data Science", color: "#202B2F" },
  { domain: "Agriculture", color: "#E5A52E" },
  { domain: "Engineering", color: "#34A0A4" },
  { domain: "Others", color: "#8FA5AA" },
];

export const PENDING_STATUSES = [
  "submitted",
  "pending",
  "under_review",
  "under review",
  "pending_approval",
  "pending approval",
  "revision_requested",
  "revision requested",
] as const;

export function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function strOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value instanceof ObjectId) return value.toString();
  return null;
}

export function toIsoOrNull(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return null;
}

export async function getExistingCollections(db: Db): Promise<Set<string>> {
  const list = await db.listCollections({}, { nameOnly: true }).toArray();
  return new Set(list.map((c) => c.name));
}

export function normalizeProjectStatus(raw: unknown): ProjectStatusBucket {
  const s = str(raw).toLowerCase().replace(/[_-]+/g, " ");
  if (
    s.includes("complete") ||
    s.includes("done") ||
    s.includes("finish") ||
    s === "approved" ||
    s === "published"
  ) {
    return "Completed";
  }
  if (
    s.includes("review") ||
    s.includes("pending") ||
    s.includes("submitted") ||
    s.includes("revision")
  ) {
    return "Under Review";
  }
  if (s.includes("hold") || s.includes("pause") || s.includes("draft")) {
    return "On Hold";
  }
  if (s.includes("reject") || s.includes("cancel") || s.includes("archive")) {
    return "Rejected";
  }
  return "Ongoing";
}

function normalizeProjectChartStatus(raw: unknown): ProjectChartStatusBucket {
  const s = str(raw).toLowerCase().replace(/[_-]+/g, " ");
  if (s.includes("complete") || s.includes("done") || s.includes("finish")) {
    return "Completed";
  }
  if (s.includes("reject") || s.includes("cancel") || s.includes("declin")) {
    return "Rejected";
  }
  if (
    s.includes("pending") ||
    s.includes("review") ||
    s.includes("submitted") ||
    s.includes("revision")
  ) {
    return "Pending Approval";
  }
  return "Active";
}

function normalizeApprovalBucket(raw: unknown): ApprovalBucket | null {
  const s = str(raw).toLowerCase().replace(/[_-]+/g, " ").trim();
  if (!s || s === "draft") return null;
  if (s === "approved" || s === "published" || s === "accepted" || s === "accepted published") {
    return "Approved";
  }
  if (s.includes("reject") || s.includes("declin")) {
    return "Rejected";
  }
  if (s.includes("revision") || s.includes("changes requested")) {
    return "Revision Required";
  }
  if (s.includes("under review") || s.includes("in review") || s === "reviewing") {
    return "Under Review";
  }
  return "Pending";
}

function normalizeDomainCategory(raw: unknown): DomainCategory {
  const s = str(raw).toLowerCase();
  if (!s) return "Others";
  if (
    s.includes("artificial intelligence") ||
    /\bai\b/.test(s) ||
    s.includes("machine learning") ||
    s.includes("deep learning") ||
    s.includes("nlp") ||
    s.includes("computer vision") ||
    s.includes("neural")
  ) {
    return "Artificial Intelligence";
  }
  if (
    s.includes("health") ||
    s.includes("medic") ||
    s.includes("clinical") ||
    s.includes("bio") ||
    s.includes("pharma") ||
    s.includes("hospital")
  ) {
    return "Healthcare";
  }
  if (
    s.includes("data science") ||
    s.includes("analytics") ||
    s.includes("big data") ||
    s.includes("statistics") ||
    s.includes("data mining")
  ) {
    return "Data Science";
  }
  if (
    s.includes("agri") ||
    s.includes("farm") ||
    s.includes("crop") ||
    s.includes("soil") ||
    s.includes("sustainab")
  ) {
    return "Agriculture";
  }
  if (
    s.includes("engineer") ||
    s.includes("iot") ||
    s.includes("robot") ||
    s.includes("embedded") ||
    s.includes("mechanical") ||
    s.includes("civil") ||
    s.includes("electrical") ||
    s.includes("electronics") ||
    s.includes("energy")
  ) {
    return "Engineering";
  }
  return "Others";
}

function isPendingStatus(raw: unknown): boolean {
  const s = str(raw).toLowerCase().replace(/[_-]+/g, " ").trim();
  if (
    !s ||
    s === "draft" ||
    s === "approved" ||
    s === "published" ||
    s === "rejected" ||
    s === "completed"
  ) {
    return false;
  }
  return (
    s === "submitted" ||
    s === "pending" ||
    s === "under review" ||
    s === "pending approval" ||
    s === "revision requested" ||
    s === "revision required" ||
    s.includes("pending") ||
    s.includes("review")
  );
}

function isPublishedPaperStatus(raw: unknown): boolean {
  const s = str(raw).toLowerCase().trim();
  return s === "published" || s === "accepted_published";
}

function computeGrowth(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  const pct = ((current - previous) / previous) * 100;
  return Math.round(pct * 10) / 10;
}

function makeKpi(
  count: number,
  currentMonth: number,
  previousMonth: number
): KpiStat {
  return {
    count,
    changePercent: computeGrowth(currentMonth, previousMonth),
    currentMonthCount: currentMonth,
    previousMonthCount: previousMonth,
  };
}

function shortenInstitutionName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 22) return trimmed;
  return `${trimmed.slice(0, 20).trim()}…`;
}

export async function logAdminAction(
  db: Db,
  params: {
    admin: AuthenticatedAdmin;
    type: AdminActivityType;
    title: string;
    description: string;
    subject?: string | null;
    entityType?: string;
    entityId?: string | null;
    href?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await db.collection("audit_logs").insertOne({
    type: params.type,
    title: params.title,
    description: params.description,
    subject: params.subject ?? null,
    actorId: ObjectId.isValid(params.admin.id)
      ? new ObjectId(params.admin.id)
      : params.admin.id,
    actorName: params.admin.fullName,
    actorRole: "admin",
    entityType: params.entityType ?? null,
    entityId: params.entityId ?? null,
    href: params.href ?? null,
    metadata: params.metadata ?? null,
    createdAt: new Date(),
  });
}

async function computeInstitutionCount(
  db: Db,
  existing: Set<string>
): Promise<number> {
  const names = new Set<string>();

  if (existing.has("institutions")) {
    const instDocs = await db
      .collection("institutions")
      .find({}, { projection: { name: 1, normalizedName: 1 } })
      .toArray();
    for (const doc of instDocs) {
      const n = (str(doc.normalizedName) || str(doc.name)).toLowerCase();
      if (n) names.add(n);
    }
  }

  if (existing.has("users")) {
    const userInsts = await db
      .collection("users")
      .aggregate<{ _id: string }>([
        { $match: { institution: { $type: "string", $ne: "" } } },
        {
          $group: {
            _id: { $toLower: { $trim: { input: "$institution" } } },
          },
        },
      ])
      .toArray();
    for (const row of userInsts) {
      if (row._id) names.add(row._id);
    }
  }

  return names.size;
}

async function computeSubmissionTrendAndBreakdowns(
  db: Db,
  existing: Set<string>,
  range: TrendRange,
  requestedYear: number
): Promise<{
  submissionTrend: AdminDashboardData["submissionTrend"];
  approvalStatusChart: AdminDashboardData["approvalStatusChart"];
  domainDistribution: AdminDashboardData["domainDistribution"];
  institutionActivity: AdminDashboardData["institutionActivity"];
  publishedPapers: number;
}> {
  const now = new Date();
  const currentYear = now.getFullYear();
  const validYear =
    Number.isInteger(requestedYear) &&
    requestedYear >= 2020 &&
    requestedYear <= currentYear + 1
      ? requestedYear
      : currentYear;

  const buckets: SubmissionTrendPoint[] = [];
  let startDate: Date;
  let endDate: Date;

  if (range === "year") {
    startDate = new Date(validYear, 0, 1);
    endDate = new Date(validYear + 1, 0, 1);
    for (let m = 0; m < 12; m++) {
      const d = new Date(validYear, m, 1);
      const key = `${validYear}-${String(m + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short" });
      buckets.push({ key, label, count: 0, submissions: 0, publications: 0 });
    }
  } else {
    const monthsCount = range === "12m" ? 12 : 6;
    startDate = new Date(
      now.getFullYear(),
      now.getMonth() - (monthsCount - 1),
      1
    );
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    for (let i = 0; i < monthsCount; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short" });
      buckets.push({ key, label, count: 0, submissions: 0, publications: 0 });
    }
  }

  const bucketMap = new Map<string, SubmissionTrendPoint>(
    buckets.map((b) => [b.key, b])
  );
  const yearsSet = new Set<number>([currentYear]);

  const approvalCounts = new Map<ApprovalBucket, number>(
    APPROVAL_STATUS_META.map((m) => [m.status, 0])
  );
  const domainCounts = new Map<DomainCategory, number>(
    DOMAIN_META.map((m) => [m.domain, 0])
  );
  const instMap = new Map<
    string,
    { label: string; projects: number; submissions: number }
  >();

  const recordInstitution = (
    rawName: string | null,
    kind: "project" | "submission"
  ) => {
    const clean = (rawName ?? "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    const existingEntry = instMap.get(key);
    if (existingEntry) {
      if (kind === "project") existingEntry.projects += 1;
      else existingEntry.submissions += 1;
    } else {
      instMap.set(key, {
        label: clean,
        projects: kind === "project" ? 1 : 0,
        submissions: kind === "submission" ? 1 : 0,
      });
    }
  };

  const addTrendPoint = (
    rawDate: unknown,
    field: "submissions" | "publications"
  ) => {
    const iso = toIsoOrNull(rawDate);
    if (!iso) return;
    const d = new Date(iso);
    yearsSet.add(d.getFullYear());
    if (d >= startDate && d < endDate) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket[field] += 1;
        if (field === "submissions") bucket.count += 1;
      }
    }
  };

  // Load user -> institution map once for enriching records missing explicit institution
  const userInstMap = new Map<string, string>();
  if (existing.has("users")) {
    const uDocs = await db
      .collection("users")
      .find(
        { institution: { $type: "string", $ne: "" } },
        { projection: { institution: 1 } }
      )
      .toArray();
    for (const u of uDocs) {
      const inst = str(u.institution);
      if (inst) userInstMap.set(u._id.toString(), inst);
    }
  }

  // Track unique submission IDs referenced by papers to avoid double counting
  const linkedSubmissionIds = new Set<string>();
  let publishedPapers = 0;

  if (existing.has("papers")) {
    const paperRows = await db
      .collection("papers")
      .find(
        {},
        {
          projection: {
            status: 1,
            submissionId: 1,
            domain: 1,
            researchDomain: 1,
            institution: 1,
            authorId: 1,
            submittedAt: 1,
            publishedAt: 1,
            updatedAt: 1,
            createdAt: 1,
          },
        }
      )
      .toArray();

    for (const p of paperRows) {
      const statusStr = str(p.status).toLowerCase();
      if (statusStr === "draft") continue;

      const linkedId = strOrNull(p.submissionId);
      if (linkedId) linkedSubmissionIds.add(linkedId);

      // Trend lines
      addTrendPoint(p.submittedAt ?? p.createdAt, "submissions");
      if (isPublishedPaperStatus(statusStr)) {
        publishedPapers += 1;
        addTrendPoint(
          p.publishedAt ?? p.updatedAt ?? p.createdAt,
          "publications"
        );
      }

      // Approval chart
      const bucket = normalizeApprovalBucket(statusStr);
      if (bucket) {
        approvalCounts.set(bucket, (approvalCounts.get(bucket) ?? 0) + 1);
      }

      // Domain chart
      const domCat = normalizeDomainCategory(p.domain ?? p.researchDomain);
      domainCounts.set(domCat, (domainCounts.get(domCat) ?? 0) + 1);

      // Institution chart
      const instName =
        strOrNull(p.institution) ??
        (strOrNull(p.authorId)
          ? userInstMap.get(strOrNull(p.authorId)!) ?? null
          : null);
      recordInstitution(instName, "submission");
    }
  }

  if (existing.has("research_submissions")) {
    const subRows = await db
      .collection("research_submissions")
      .find(
        { status: { $ne: "draft" } },
        {
          projection: {
            status: 1,
            researchDomain: 1,
            domain: 1,
            institution: 1,
            studentId: 1,
            submittedAt: 1,
            updatedAt: 1,
            createdAt: 1,
          },
        }
      )
      .toArray();

    for (const s of subRows) {
      if (linkedSubmissionIds.has(s._id.toString())) continue;

      const statusStr = str(s.status).toLowerCase();
      addTrendPoint(s.submittedAt ?? s.createdAt, "submissions");
      if (isPublishedPaperStatus(statusStr)) {
        addTrendPoint(s.updatedAt ?? s.createdAt, "publications");
      }

      const bucket = normalizeApprovalBucket(statusStr);
      if (bucket) {
        approvalCounts.set(bucket, (approvalCounts.get(bucket) ?? 0) + 1);
      }

      const domCat = normalizeDomainCategory(s.researchDomain ?? s.domain);
      domainCounts.set(domCat, (domainCounts.get(domCat) ?? 0) + 1);

      const instName =
        strOrNull(s.institution) ??
        (strOrNull(s.studentId)
          ? userInstMap.get(strOrNull(s.studentId)!) ?? null
          : null);
      recordInstitution(instName, "submission");
    }
  }

  if (existing.has("projects")) {
    const projectRows = await db
      .collection("projects")
      .find(
        {},
        {
          projection: {
            domain: 1,
            researchDomain: 1,
            institution: 1,
            ownerId: 1,
            studentId: 1,
          },
        }
      )
      .toArray();

    for (const pr of projectRows) {
      const domCat = normalizeDomainCategory(pr.domain ?? pr.researchDomain);
      domainCounts.set(domCat, (domainCounts.get(domCat) ?? 0) + 1);

      const ownerId = strOrNull(pr.ownerId) ?? strOrNull(pr.studentId);
      const instName =
        strOrNull(pr.institution) ??
        (ownerId ? userInstMap.get(ownerId) ?? null : null);
      recordInstitution(instName, "project");
    }
  }

  const availableYears = Array.from(yearsSet).sort((a, b) => b - a);
  const totalSubmissions = buckets.reduce((sum, b) => sum + b.submissions, 0);
  const totalPublications = buckets.reduce((sum, b) => sum + b.publications, 0);

  const approvalItems: ApprovalStatusChartItem[] = APPROVAL_STATUS_META.map(
    (m) => ({
      status: m.status,
      count: approvalCounts.get(m.status) ?? 0,
      color: m.color,
    })
  );
  const approvalTotal = approvalItems.reduce((sum, i) => sum + i.count, 0);

  const domainTotal = Array.from(domainCounts.values()).reduce(
    (sum, n) => sum + n,
    0
  );
  const domainItems: DomainDistributionItem[] = DOMAIN_META.map((m) => {
    const count = domainCounts.get(m.domain) ?? 0;
    return {
      domain: m.domain,
      count,
      percentage:
        domainTotal > 0 ? Math.round((count / domainTotal) * 100) : 0,
      color: m.color,
    };
  });

  const institutionItems: InstitutionActivityItem[] = Array.from(
    instMap.values()
  )
    .map((entry) => ({
      institution: entry.label,
      shortName: shortenInstitutionName(entry.label),
      projects: entry.projects,
      submissions: entry.submissions,
      total: entry.projects + entry.submissions,
    }))
    .sort((a, b) => b.total - a.total || b.projects - a.projects)
    .slice(0, 8);

  const totalInstProjects = institutionItems.reduce(
    (sum, i) => sum + i.projects,
    0
  );
  const totalInstSubmissions = institutionItems.reduce(
    (sum, i) => sum + i.submissions,
    0
  );

  return {
    submissionTrend: {
      range,
      year: validYear,
      availableYears,
      totalInRange: totalSubmissions,
      totalSubmissions,
      totalPublications,
      points: buckets,
    },
    approvalStatusChart: {
      total: approvalTotal,
      items: approvalItems,
    },
    domainDistribution: {
      total: domainTotal,
      items: domainItems,
    },
    institutionActivity: {
      totalProjects: totalInstProjects,
      totalSubmissions: totalInstSubmissions,
      items: institutionItems,
    },
    publishedPapers,
  };
}

export async function getAdminActivities(
  db: Db,
  existing: Set<string>,
  options: { limit?: number; page?: number; type?: string } = {}
): Promise<{ items: AdminActivityItem[]; total: number }> {
  const limit = Math.max(1, Math.min(100, options.limit ?? 8));
  const page = Math.max(1, options.page ?? 1);
  const typeFilter = str(options.type).toLowerCase();

  const events: AdminActivityItem[] = [];
  const loggedEntityIds = new Set<string>();

  if (existing.has("audit_logs")) {
    const logs = await db
      .collection("audit_logs")
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    for (const doc of logs) {
      const ts = toIsoOrNull(doc.createdAt);
      if (!ts) continue;
      const entityId = strOrNull(doc.entityId);
      if (entityId) loggedEntityIds.add(`${str(doc.type)}:${entityId}`);
      events.push({
        id: `audit-${doc._id.toString()}`,
        type: (str(doc.type) as AdminActivityType) || "admin_action",
        title: str(doc.title) || "Administrative action",
        description: str(doc.description) || "Platform record updated",
        subject: strOrNull(doc.subject),
        actorName: strOrNull(doc.actorName),
        timestamp: ts,
        href: strOrNull(doc.href),
      });
    }
  }

  if (existing.has("users")) {
    const users = await db
      .collection("users")
      .find(
        {},
        { projection: { fullName: 1, role: 1, institution: 1, createdAt: 1 } }
      )
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray();

    for (const u of users) {
      const ts = toIsoOrNull(u.createdAt);
      if (!ts) continue;
      if (loggedEntityIds.has(`user_registered:${u._id.toString()}`)) continue;
      const roleLabel = ROLE_LABELS[str(u.role)] ?? (str(u.role) || "User");
      const name = str(u.fullName) || "New user";
      events.push({
        id: `user-${u._id.toString()}`,
        type: "user_registered",
        title: "New user registered",
        description: `${roleLabel} account joined SEAD${
          str(u.institution) ? ` from ${str(u.institution)}` : ""
        }.`,
        subject: name,
        actorName: name,
        timestamp: ts,
        href: "/admin/users",
      });
    }
  }

  if (existing.has("institutions")) {
    const insts = await db
      .collection("institutions")
      .find({}, { projection: { name: 1, location: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    for (const inst of insts) {
      const ts = toIsoOrNull(inst.createdAt);
      if (!ts) continue;
      if (loggedEntityIds.has(`institution_registered:${inst._id.toString()}`))
        continue;
      const name = str(inst.name) || "Institution";
      events.push({
        id: `inst-${inst._id.toString()}`,
        type: "institution_registered",
        title: "New institution registered",
        description: str(inst.location)
          ? `Registered from ${str(inst.location)}.`
          : "Added to the SEAD academic network.",
        subject: name,
        actorName: null,
        timestamp: ts,
        href: "/admin/institutions",
      });
    }
  }

  if (existing.has("research_submissions")) {
    const subs = await db
      .collection("research_submissions")
      .find(
        { status: { $ne: "draft" } },
        {
          projection: {
            projectTitle: 1,
            researchDomain: 1,
            status: 1,
            submittedAt: 1,
            createdAt: 1,
            updatedAt: 1,
            studentId: 1,
          },
        }
      )
      .sort({ submittedAt: -1, createdAt: -1 })
      .limit(25)
      .toArray();

    for (const s of subs) {
      const statusLower = str(s.status).toLowerCase();
      const ts =
        statusLower === "approved" || statusLower === "rejected"
          ? toIsoOrNull(s.updatedAt) ??
            toIsoOrNull(s.submittedAt) ??
            toIsoOrNull(s.createdAt)
          : toIsoOrNull(s.submittedAt) ?? toIsoOrNull(s.createdAt);
      if (!ts) continue;

      const titleText = str(s.projectTitle) || "Untitled Research Submission";
      let actType: AdminActivityType = "paper_submitted";
      let heading = "Research proposal submitted";
      let desc = str(s.researchDomain)
        ? `Submitted in ${str(s.researchDomain)}.`
        : "Awaiting administrator review.";

      if (statusLower === "approved") {
        actType = "submission_approved";
        heading = "Submission approved";
        desc = "Approved by platform administration.";
      } else if (statusLower === "rejected") {
        actType = "submission_rejected";
        heading = "Submission rejected";
        desc = "Declined during administrative review.";
      }

      if (loggedEntityIds.has(`${actType}:${s._id.toString()}`)) continue;

      events.push({
        id: `sub-${s._id.toString()}`,
        type: actType,
        title: heading,
        description: desc,
        subject: titleText,
        actorName: null,
        timestamp: ts,
        href: `/admin/submissions/${s._id.toString()}?source=research_submission`,
      });
    }
  }

  if (existing.has("papers")) {
    const papers = await db
      .collection("papers")
      .find(
        { status: { $ne: "draft" } },
        {
          projection: {
            title: 1,
            authors: 1,
            status: 1,
            submittedAt: 1,
            publishedAt: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(25)
      .toArray();

    for (const p of papers) {
      const published = isPublishedPaperStatus(p.status);
      const ts = published
        ? toIsoOrNull(p.publishedAt) ?? toIsoOrNull(p.createdAt)
        : toIsoOrNull(p.submittedAt) ?? toIsoOrNull(p.createdAt);
      if (!ts) continue;

      const actType: AdminActivityType = published
        ? "paper_published"
        : "paper_submitted";
      if (loggedEntityIds.has(`${actType}:${p._id.toString()}`)) continue;

      events.push({
        id: `paper-${p._id.toString()}`,
        type: actType,
        title: published ? "Paper published" : "Research paper submitted",
        description: str(p.authors)
          ? `By ${str(p.authors)}`
          : published
          ? "Paper marked as published on SEAD."
          : "Paper submitted for review.",
        subject: str(p.title) || "Untitled Paper",
        actorName: strOrNull(p.authors),
        timestamp: ts,
        href: "/admin/papers",
      });
    }
  }

  if (existing.has("projects")) {
    const projects = await db
      .collection("projects")
      .find(
        {},
        { projection: { title: 1, status: 1, createdAt: 1, updatedAt: 1 } }
      )
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(20)
      .toArray();

    for (const pr of projects) {
      const ts = toIsoOrNull(pr.updatedAt) ?? toIsoOrNull(pr.createdAt);
      if (!ts) continue;
      const statusLower = str(pr.status).toLowerCase();
      const approved =
        statusLower === "approved" ||
        statusLower === "completed" ||
        statusLower === "ongoing";
      const actType: AdminActivityType = approved
        ? "project_approved"
        : "project_created";
      if (loggedEntityIds.has(`${actType}:${pr._id.toString()}`)) continue;

      events.push({
        id: `proj-${pr._id.toString()}`,
        type: actType,
        title:
          statusLower === "approved"
            ? "Project approved"
            : "Research project updated",
        description: `Status: ${str(pr.status) || "Ongoing"}`,
        subject: str(pr.title) || "Untitled Project",
        actorName: null,
        timestamp: ts,
        href: "/admin/projects",
      });
    }
  }

  if (existing.has("reviewers")) {
    const revs = await db
      .collection("reviewers")
      .find({}, { projection: { fullName: 1, specialization: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(15)
      .toArray();

    for (const r of revs) {
      const ts = toIsoOrNull(r.createdAt);
      if (!ts) continue;
      if (loggedEntityIds.has(`reviewer_assigned:${r._id.toString()}`)) continue;
      events.push({
        id: `rev-${r._id.toString()}`,
        type: "reviewer_assigned",
        title: "Reviewer added",
        description: str(r.specialization)
          ? `Assigned specialty: ${str(r.specialization)}`
          : "Added to the SEAD peer review panel.",
        subject: str(r.fullName) || "Reviewer",
        actorName: strOrNull(r.fullName),
        timestamp: ts,
        href: "/admin/reviewers",
      });
    }
  }

  if (existing.has("team_activities")) {
    const teamActs = await db
      .collection("team_activities")
      .find({})
      .sort({ createdAt: -1 })
      .limit(15)
      .toArray();

    for (const ta of teamActs) {
      const ts = toIsoOrNull(ta.createdAt);
      if (!ts) continue;
      events.push({
        id: `tact-${ta._id.toString()}`,
        type: "team_activity",
        title: str(ta.title) || "Team activity",
        description: str(ta.description) || "Collaboration update recorded.",
        subject: strOrNull(ta.actorName),
        actorName: strOrNull(ta.actorName),
        timestamp: ts,
        href: "/admin/reports",
      });
    }
  }

  const filtered =
    typeFilter && typeFilter !== "all"
      ? events.filter((e) => e.type === typeFilter)
      : events;

  filtered.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const total = filtered.length;
  const start = (page - 1) * limit;
  return {
    items: filtered.slice(start, start + limit),
    total,
  };
}

async function resolveUserNamesByIds(
  db: Db,
  existing: Set<string>,
  ids: Set<string>
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.size === 0 || !existing.has("users")) return map;

  const objectIds = Array.from(ids)
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  if (objectIds.length === 0) return map;

  const users = await db
    .collection("users")
    .find(
      { _id: { $in: objectIds } },
      { projection: { fullName: 1, email: 1 } }
    )
    .toArray();

  for (const u of users) {
    map.set(
      u._id.toString(),
      str(u.fullName) || str(u.email) || "SEAD User"
    );
  }
  return map;
}

export async function getPendingApprovals(
  db: Db,
  existing: Set<string>,
  limit = 6
): Promise<{ items: PendingApprovalItem[]; total: number }> {
  const rawItems: Array<{
    id: string;
    source: PendingApprovalItem["source"];
    sourceLabel: string;
    title: string;
    domain: string | null;
    status: string;
    submitterId: string | null;
    submitterName: string | null;
    referenceId: string | null;
    submittedAt: string | null;
    linkedSubmissionId: string | null;
    href: string;
  }> = [];

  const userIdsToResolve = new Set<string>();
  const paperLinkedSubIds = new Set<string>();

  if (existing.has("papers")) {
    const papers = await db
      .collection("papers")
      .find(
        {},
        {
          projection: {
            title: 1,
            domain: 1,
            status: 1,
            authors: 1,
            authorId: 1,
            submissionId: 1,
            submittedAt: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ submittedAt: -1, createdAt: -1 })
      .toArray();

    for (const p of papers) {
      if (!isPendingStatus(p.status)) continue;
      const linked = strOrNull(p.submissionId);
      if (linked) paperLinkedSubIds.add(linked);
      const authorId = strOrNull(p.authorId);
      if (authorId && ObjectId.isValid(authorId)) userIdsToResolve.add(authorId);
      rawItems.push({
        id: p._id.toString(),
        source: "paper",
        sourceLabel: "Research Paper",
        title: str(p.title) || "Untitled Research Paper",
        domain: strOrNull(p.domain),
        status: str(p.status) || "Pending",
        submitterId: authorId,
        submitterName: strOrNull(p.authors),
        referenceId: null,
        submittedAt: toIsoOrNull(p.submittedAt) ?? toIsoOrNull(p.createdAt),
        linkedSubmissionId: linked,
        href: `/admin/submissions/${p._id.toString()}?source=paper`,
      });
    }
  }

  if (existing.has("research_submissions")) {
    const subs = await db
      .collection("research_submissions")
      .find(
        {},
        {
          projection: {
            projectTitle: 1,
            researchDomain: 1,
            projectType: 1,
            status: 1,
            referenceId: 1,
            studentId: 1,
            submittedAt: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ submittedAt: -1, createdAt: -1 })
      .toArray();

    for (const s of subs) {
      if (paperLinkedSubIds.has(s._id.toString())) continue;
      if (!isPendingStatus(s.status)) continue;
      const sid = strOrNull(s.studentId);
      if (sid && ObjectId.isValid(sid)) userIdsToResolve.add(sid);
      const pType = str(s.projectType);
      rawItems.push({
        id: s._id.toString(),
        source: "research_submission",
        sourceLabel: pType || "Research Proposal",
        title: str(s.projectTitle) || "Untitled Research Submission",
        domain: strOrNull(s.researchDomain),
        status: str(s.status) || "submitted",
        submitterId: sid,
        submitterName: null,
        referenceId: strOrNull(s.referenceId),
        submittedAt: toIsoOrNull(s.submittedAt) ?? toIsoOrNull(s.createdAt),
        linkedSubmissionId: null,
        href: `/admin/submissions/${s._id.toString()}?source=research_submission`,
      });
    }
  }

  if (existing.has("projects")) {
    const projects = await db
      .collection("projects")
      .find(
        {},
        {
          projection: {
            title: 1,
            domain: 1,
            researchDomain: 1,
            status: 1,
            ownerId: 1,
            studentId: 1,
            ownerName: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        }
      )
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    for (const pr of projects) {
      if (!isPendingStatus(pr.status)) continue;
      const oid = strOrNull(pr.ownerId) ?? strOrNull(pr.studentId);
      if (oid && ObjectId.isValid(oid)) userIdsToResolve.add(oid);
      rawItems.push({
        id: pr._id.toString(),
        source: "project",
        sourceLabel: "Research Project",
        title: str(pr.title) || "Untitled Research Project",
        domain: strOrNull(pr.domain) ?? strOrNull(pr.researchDomain),
        status: str(pr.status) || "Pending",
        submitterId: oid,
        submitterName: strOrNull(pr.ownerName),
        referenceId: null,
        submittedAt: toIsoOrNull(pr.updatedAt) ?? toIsoOrNull(pr.createdAt),
        linkedSubmissionId: null,
        href: `/admin/submissions/${pr._id.toString()}?source=project`,
      });
    }
  }

  const userNameMap = await resolveUserNamesByIds(db, existing, userIdsToResolve);

  rawItems.sort((a, b) => {
    const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
    const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
    return tb - ta;
  });

  const mapped: PendingApprovalItem[] = rawItems.slice(0, limit).map((item) => ({
    id: item.id,
    source: item.source,
    sourceLabel: item.sourceLabel,
    title: item.title,
    domain: item.domain,
    status: item.status,
    submitterName:
      item.submitterName ??
      (item.submitterId ? userNameMap.get(item.submitterId) ?? null : null),
    referenceId: item.referenceId,
    submittedAt: item.submittedAt,
    href: item.href,
  }));

  return { items: mapped, total: rawItems.length };
}

export async function getAdminNotifications(
  db: Db,
  existing: Set<string>,
  adminId: string,
  limit = 12
): Promise<{ items: AdminNotificationItem[]; unreadCount: number }> {
  if (!existing.has("notifications")) {
    return { items: [], unreadCount: 0 };
  }

  const idCandidates: Array<ObjectId | string> = ObjectId.isValid(adminId)
    ? [new ObjectId(adminId), adminId]
    : [adminId];

  const filter = {
    $or: [
      { audience: "admin" },
      { audience: "all" },
      { userId: { $in: idCandidates } },
      { recipientRole: "admin" },
    ],
  };

  let docs = await db
    .collection("notifications")
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  if (docs.length === 0) {
    docs = await db
      .collection("notifications")
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }

  const items: AdminNotificationItem[] = docs.map((doc) => ({
    id: doc._id.toString(),
    title: str(doc.title) || "Platform Notification",
    message: str(doc.message) || str(doc.description) || "Update recorded in SEAD.",
    read: doc.read === true || doc.isRead === true,
    category: str(doc.category) || "platform",
    createdAt: toIsoOrNull(doc.createdAt),
    href: strOrNull(doc.href),
  }));

  return {
    items,
    unreadCount: items.filter((n) => !n.read).length,
  };
}

export async function getAdminDashboardData(
  admin: AuthenticatedAdmin,
  options: { range?: TrendRange; year?: number } = {}
): Promise<AdminDashboardData> {
  const client = await clientPromise;
  const db = client.db("sead");
  await ensureAdminIndexes(db);

  const existing = await getExistingCollections(db);
  const now = new Date();
  const range: TrendRange =
    options.range === "12m" || options.range === "year" ? options.range : "6m";
  const year = options.year ?? now.getFullYear();

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  // 1. User Role Aggregation + Monthly Growth
  const roleCounts = new Map<string, number>();
  const currentMonthByRole = new Map<string, number>();
  const prevMonthByRole = new Map<string, number>();
  let totalUsers = 0;
  let totalUsersThisMonth = 0;
  let totalUsersLastMonth = 0;

  if (existing.has("users")) {
    const userFacet = await db
      .collection("users")
      .aggregate<{
        byRole: Array<{ _id: string; count: number }>;
        thisMonth: Array<{ _id: string; count: number }>;
        lastMonth: Array<{ _id: string; count: number }>;
      }>([
        {
          $facet: {
            byRole: [{ $group: { _id: "$role", count: { $sum: 1 } } }],
            thisMonth: [
              { $match: { createdAt: { $gte: startOfThisMonth } } },
              { $group: { _id: "$role", count: { $sum: 1 } } },
            ],
            lastMonth: [
              {
                $match: {
                  createdAt: { $gte: startOfLastMonth, $lt: startOfThisMonth },
                },
              },
              { $group: { _id: "$role", count: { $sum: 1 } } },
            ],
          },
        },
      ])
      .toArray();

    const facet = userFacet[0];
    if (facet) {
      for (const r of facet.byRole) {
        const k = str(r._id).toLowerCase();
        roleCounts.set(k, (roleCounts.get(k) ?? 0) + r.count);
        totalUsers += r.count;
      }
      for (const r of facet.thisMonth) {
        const k = str(r._id).toLowerCase();
        currentMonthByRole.set(k, (currentMonthByRole.get(k) ?? 0) + r.count);
        totalUsersThisMonth += r.count;
      }
      for (const r of facet.lastMonth) {
        const k = str(r._id).toLowerCase();
        prevMonthByRole.set(k, (prevMonthByRole.get(k) ?? 0) + r.count);
        totalUsersLastMonth += r.count;
      }
    }
  }

  // Chart 1 – User Distribution (6 categories)
  const distTotal = USER_DISTRIBUTION_META.reduce(
    (sum, m) => sum + (roleCounts.get(m.role) ?? 0),
    0
  );
  const userDistributionItems: UserDistributionItem[] =
    USER_DISTRIBUTION_META.map((m) => {
      const count = roleCounts.get(m.role) ?? 0;
      return {
        role: m.role,
        label: m.label,
        count,
        percentage: distTotal > 0 ? Math.round((count / distTotal) * 100) : 0,
        color: m.color,
      };
    });

  // 2. Institutions count & growth
  const [institutionCount, instThisMonth, instLastMonth] = await Promise.all([
    computeInstitutionCount(db, existing),
    existing.has("institutions")
      ? db
          .collection("institutions")
          .countDocuments({ createdAt: { $gte: startOfThisMonth } })
      : Promise.resolve(0),
    existing.has("institutions")
      ? db.collection("institutions").countDocuments({
          createdAt: { $gte: startOfLastMonth, $lt: startOfThisMonth },
        })
      : Promise.resolve(0),
  ]);

  // 3. Project status distribution (both 4-bucket chart & legacy 5-bucket)
  const statusMap = new Map<ProjectStatusBucket, number>(
    PROJECT_STATUS_META.map((m) => [m.status, 0])
  );
  const chartStatusMap = new Map<ProjectChartStatusBucket, number>(
    PROJECT_CHART_META.map((m) => [m.status, 0])
  );
  let totalProjects = 0;

  if (existing.has("projects")) {
    const projectStatusRows = await db
      .collection("projects")
      .aggregate<{ _id: unknown; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray();

    for (const row of projectStatusRows) {
      const legacyBucket = normalizeProjectStatus(row._id);
      statusMap.set(legacyBucket, (statusMap.get(legacyBucket) ?? 0) + row.count);

      const chartBucket = normalizeProjectChartStatus(row._id);
      chartStatusMap.set(
        chartBucket,
        (chartStatusMap.get(chartBucket) ?? 0) + row.count
      );
      totalProjects += row.count;
    }
  }

  const projectStatusItems: ProjectStatusItem[] = PROJECT_STATUS_META.map(
    (m) => {
      const count = statusMap.get(m.status) ?? 0;
      return {
        status: m.status,
        count,
        percentage:
          totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0,
        color: m.color,
      };
    }
  );

  const projectChartItems: ProjectChartStatusItem[] = PROJECT_CHART_META.map(
    (m) => {
      const count = chartStatusMap.get(m.status) ?? 0;
      return {
        status: m.status,
        count,
        percentage:
          totalProjects > 0 ? Math.round((count / totalProjects) * 100) : 0,
        color: m.color,
      };
    }
  );

  // 4. Parallel fetch analytics, activities, pending approvals, notifications
  const [analytics, activitiesResult, pendingResult, notificationsResult] =
    await Promise.all([
      computeSubmissionTrendAndBreakdowns(db, existing, range, year),
      getAdminActivities(db, existing, { limit: 6, page: 1 }),
      getPendingApprovals(db, existing, 5),
      getAdminNotifications(db, existing, admin.id, 10),
    ]);

  return {
    admin,
    syncedAt: new Date().toISOString(),
    stats: {
      totalUsers: makeKpi(totalUsers, totalUsersThisMonth, totalUsersLastMonth),
      students: makeKpi(
        roleCounts.get("student") ?? 0,
        currentMonthByRole.get("student") ?? 0,
        prevMonthByRole.get("student") ?? 0
      ),
      faculty: makeKpi(
        roleCounts.get("faculty") ?? 0,
        currentMonthByRole.get("faculty") ?? 0,
        prevMonthByRole.get("faculty") ?? 0
      ),
      researchers: makeKpi(
        roleCounts.get("researcher") ?? 0,
        currentMonthByRole.get("researcher") ?? 0,
        prevMonthByRole.get("researcher") ?? 0
      ),
      institutions: makeKpi(institutionCount, instThisMonth, instLastMonth),
      mentorsCount: roleCounts.get("mentor") ?? 0,
      collegesCount: roleCounts.get("college") ?? 0,
      industryExpertsCount: roleCounts.get("industry_expert") ?? 0,
      adminsCount: roleCounts.get("admin") ?? 0,
    },
    userDistribution: {
      total: distTotal,
      items: userDistributionItems,
    },
    projectStatusChart: {
      total: totalProjects,
      items: projectChartItems,
    },
    projectStatuses: {
      total: totalProjects,
      items: projectStatusItems,
    },
    submissionTrend: analytics.submissionTrend,
    approvalStatusChart: analytics.approvalStatusChart,
    institutionActivity: analytics.institutionActivity,
    domainDistribution: analytics.domainDistribution,
    publicationOutcomes: {
      publishedPapers: analytics.publishedPapers,
      pendingApprovals: pendingResult.total,
    },
    recentActivities: activitiesResult.items,
    totalActivitiesCount: activitiesResult.total,
    pendingApprovals: pendingResult.items,
    pendingApprovalsCount: pendingResult.total,
    notifications: notificationsResult.items,
    unreadNotificationsCount: notificationsResult.unreadCount,
  };
}

export async function getAdminReportsData(): Promise<AdminReportsData> {
  const client = await clientPromise;
  const db = client.db("sead");
  const existing = await getExistingCollections(db);

  const [
    usersCount,
    instCount,
    projectsCount,
    papersCount,
    subsCount,
    teamsCount,
    reviewersCount,
    roleRows,
    subStatusRows,
    subDomainRows,
    projectDomainRows,
    pendingResult,
    publishedPapersCount,
  ] = await Promise.all([
    existing.has("users") ? db.collection("users").countDocuments() : 0,
    computeInstitutionCount(db, existing),
    existing.has("projects") ? db.collection("projects").countDocuments() : 0,
    existing.has("papers") ? db.collection("papers").countDocuments() : 0,
    existing.has("research_submissions")
      ? db
          .collection("research_submissions")
          .countDocuments({ status: { $ne: "draft" } })
      : 0,
    existing.has("teams") ? db.collection("teams").countDocuments() : 0,
    existing.has("reviewers") ? db.collection("reviewers").countDocuments() : 0,
    existing.has("users")
      ? db
          .collection("users")
          .aggregate<{ _id: string; count: number }>([
            { $group: { _id: "$role", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray()
      : ([] as Array<{ _id: string; count: number }>),
    existing.has("research_submissions")
      ? db
          .collection("research_submissions")
          .aggregate<{ _id: string; count: number }>([
            { $group: { _id: "$status", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray()
      : ([] as Array<{ _id: string; count: number }>),
    existing.has("research_submissions")
      ? db
          .collection("research_submissions")
          .aggregate<{ _id: string; count: number }>([
            { $match: { researchDomain: { $type: "string", $ne: "" } } },
            { $group: { _id: "$researchDomain", count: { $sum: 1 } } },
          ])
          .toArray()
      : ([] as Array<{ _id: string; count: number }>),
    existing.has("projects")
      ? db
          .collection("projects")
          .aggregate<{ _id: string; count: number }>([
            {
              $project: {
                d: { $ifNull: ["$domain", "$researchDomain"] },
              },
            },
            { $match: { d: { $type: "string", $ne: "" } } },
            { $group: { _id: "$d", count: { $sum: 1 } } },
          ])
          .toArray()
      : ([] as Array<{ _id: string; count: number }>),
    getPendingApprovals(db, existing, 1000),
    existing.has("papers")
      ? db
          .collection("papers")
          .countDocuments({ status: { $in: ["published", "Published"] } })
      : 0,
  ]);

  const domainMap = new Map<string, number>();
  for (const row of [...subDomainRows, ...projectDomainRows]) {
    const key = str(row._id);
    if (!key) continue;
    domainMap.set(key, (domainMap.get(key) ?? 0) + row.count);
  }

  return {
    roleDistribution: roleRows.map((r) => ({
      role: str(r._id) || "unknown",
      label: ROLE_LABELS[str(r._id)] ?? (str(r._id) || "Unknown"),
      count: r.count,
    })),
    domainDistribution: Array.from(domainMap.entries())
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    submissionStatusDistribution: subStatusRows.map((s) => ({
      status: str(s._id) || "unknown",
      count: s.count,
    })),
    totals: {
      users: usersCount,
      institutions: instCount,
      projects: projectsCount,
      papers: papersCount,
      submissions: subsCount,
      teams: teamsCount,
      reviewers: reviewersCount,
      publishedPapers: publishedPapersCount,
      pendingApprovals: pendingResult.total,
    },
    generatedAt: new Date().toISOString(),
  };
}

export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? "");
  const escaped = s.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function formatAdminError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return fallback;
  }
  return fallback;
}

export function safeObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export type { Document };
