import { ObjectId, type Db, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import type {
  ActivityItem,
  AuthenticatedStudent,
  MilestoneKey,
  NotificationItem,
  OngoingProjectItem,
  ProjectMilestoneItem,
  ProjectProgressSummary,
  StudentDashboardData,
  UpcomingTaskItem,
} from "@/lib/student-types";

const MILESTONE_DEFINITIONS: ReadonlyArray<{
  key: MilestoneKey;
  label: string;
  aliases: readonly string[];
}> = [
  {
    key: "problem_definition",
    label: "Problem Definition",
    aliases: ["problem definition", "problem_definition", "problem"],
  },
  {
    key: "literature_review",
    label: "Literature Review",
    aliases: ["literature review", "literature_review", "literature"],
  },
  {
    key: "implementation",
    label: "Implementation",
    aliases: ["implementation", "development", "execution"],
  },
  {
    key: "report_submission",
    label: "Report & Submission",
    aliases: [
      "report & submission",
      "report and submission",
      "report_submission",
      "submission",
      "report",
    ],
  },
];

function toIsoString(value: unknown): string | null {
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

function toStringValue(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (value instanceof ObjectId) {
    return value.toString();
  }
  return null;
}

function toClampedPercentage(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(100, Math.round(value)));
  }
  return null;
}

function buildStudentIdCandidates(studentId: string): Array<ObjectId | string> {
  return ObjectId.isValid(studentId)
    ? [new ObjectId(studentId), studentId]
    : [studentId];
}

function buildStudentFilter(candidates: Array<ObjectId | string>) {
  return {
    $or: [
      { studentId: { $in: candidates } },
      { userId: { $in: candidates } },
      { ownerId: { $in: candidates } },
      { memberIds: { $in: candidates } },
      { teamMemberIds: { $in: candidates } },
      { submittedBy: { $in: candidates } },
      { recipientId: { $in: candidates } },
      { assignedTo: { $in: candidates } },
      { assignedToUserId: { $in: candidates } },
    ],
  };
}

function extractTeammateKeys(
  projectDocs: Document[],
  studentId: string
): Set<string> {
  const members = new Set<string>();

  for (const doc of projectDocs) {
    const candidateArrays = [
      doc.memberIds,
      doc.teamMemberIds,
      doc.teamMembers,
      doc.members,
    ];

    for (const arr of candidateArrays) {
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item instanceof ObjectId) {
          const idStr = item.toString();
          if (idStr !== studentId) members.add(idStr);
        } else if (typeof item === "string" && item.trim()) {
          if (item.trim() !== studentId) members.add(item.trim());
        } else if (item && typeof item === "object") {
          const record = item as Record<string, unknown>;
          const idVal =
            toStringValue(record.userId) ??
            toStringValue(record.studentId) ??
            toStringValue(record._id) ??
            toStringValue(record.email);
          if (idVal && idVal !== studentId) {
            members.add(idVal);
          }
        }
      }
    }
  }

  return members;
}

async function resolveMentorNames(
  db: Db,
  existingCollections: Set<string>,
  projectDocs: Document[],
  assignmentDocs: Document[]
): Promise<Map<string, string>> {
  const mentorIds = new Set<string>();

  for (const doc of [...projectDocs, ...assignmentDocs]) {
    const mId = toStringValue(doc.mentorId);
    if (mId && ObjectId.isValid(mId)) {
      mentorIds.add(mId);
    }
  }

  const mentorNameMap = new Map<string, string>();
  if (mentorIds.size === 0 || !existingCollections.has("users")) {
    return mentorNameMap;
  }

  const objectIds = Array.from(mentorIds).map((id) => new ObjectId(id));
  const mentors = await db
    .collection("users")
    .find(
      { _id: { $in: objectIds } },
      { projection: { fullName: 1, name: 1 } }
    )
    .toArray();

  for (const mentor of mentors) {
    const name =
      toStringValue(mentor.fullName) ?? toStringValue(mentor.name) ?? null;
    if (name) {
      mentorNameMap.set(mentor._id.toString(), name);
    }
  }

  return mentorNameMap;
}

function buildProgressSummary(
  progressDocs: Document[],
  projectDocs: Document[]
): ProjectProgressSummary {
  const sortedProgress = [...progressDocs].sort((a, b) => {
    const aTime = new Date(
      toIsoString(a.updatedAt) ?? toIsoString(a.createdAt) ?? 0
    ).getTime();
    const bTime = new Date(
      toIsoString(b.updatedAt) ?? toIsoString(b.createdAt) ?? 0
    ).getTime();
    return bTime - aTime;
  });

  const latestProgressDoc = sortedProgress[0];
  const latestProjectDoc = projectDocs[0];

  const rawMilestones: unknown =
    latestProgressDoc?.milestones ?? latestProjectDoc?.milestones ?? null;

  const matchedMilestones: ProjectMilestoneItem[] = [];

  if (Array.isArray(rawMilestones) && rawMilestones.length > 0) {
    for (const def of MILESTONE_DEFINITIONS) {
      const found = rawMilestones.find((entry) => {
        if (!entry || typeof entry !== "object") return false;
        const rec = entry as Record<string, unknown>;
        const rawKey = (
          toStringValue(rec.key) ??
          toStringValue(rec.name) ??
          toStringValue(rec.title) ??
          ""
        ).toLowerCase();
        return def.aliases.some((alias) => rawKey.includes(alias));
      }) as Record<string, unknown> | undefined;

      if (found) {
        const pct =
          toClampedPercentage(found.progress) ??
          toClampedPercentage(found.percentage) ??
          (found.completed === true ? 100 : null);
        matchedMilestones.push({
          key: def.key,
          label: def.label,
          progress: pct,
          status:
            toStringValue(found.status) ??
            (pct === 100 ? "Completed" : pct !== null ? "In Progress" : null),
          updatedAt: toIsoString(found.updatedAt),
        });
      }
    }
  } else if (
    rawMilestones &&
    typeof rawMilestones === "object" &&
    !Array.isArray(rawMilestones)
  ) {
    const milestoneMap = rawMilestones as Record<string, unknown>;
    for (const def of MILESTONE_DEFINITIONS) {
      const entry = milestoneMap[def.key] ?? milestoneMap[def.label];
      if (typeof entry === "number") {
        matchedMilestones.push({
          key: def.key,
          label: def.label,
          progress: toClampedPercentage(entry),
          status: entry >= 100 ? "Completed" : "In Progress",
          updatedAt: null,
        });
      } else if (entry && typeof entry === "object") {
        const rec = entry as Record<string, unknown>;
        const pct =
          toClampedPercentage(rec.progress) ??
          toClampedPercentage(rec.percentage);
        matchedMilestones.push({
          key: def.key,
          label: def.label,
          progress: pct,
          status: toStringValue(rec.status),
          updatedAt: toIsoString(rec.updatedAt),
        });
      }
    }
  }

  const explicitOverall =
    toClampedPercentage(latestProgressDoc?.overallProgress) ??
    toClampedPercentage(latestProgressDoc?.progress) ??
    toClampedPercentage(latestProjectDoc?.progress) ??
    toClampedPercentage(latestProjectDoc?.completionPercentage);

  const milestoneValues = matchedMilestones
    .map((m) => m.progress)
    .filter((v): v is number => v !== null);

  const computedOverall =
    explicitOverall !== null
      ? explicitOverall
      : milestoneValues.length > 0
      ? Math.round(
          milestoneValues.reduce((sum, val) => sum + val, 0) /
            milestoneValues.length
        )
      : null;

  const hasData = computedOverall !== null || matchedMilestones.length > 0;

  return {
    hasData,
    overallProgress: computedOverall,
    projectTitle:
      toStringValue(latestProgressDoc?.projectTitle) ??
      toStringValue(latestProjectDoc?.title) ??
      null,
    milestones: matchedMilestones,
  };
}

function buildActivities(
  explicitActivities: Document[],
  submissionDocs: Document[],
  assignmentDocs: Document[],
  progressDocs: Document[],
  messageDocs: Document[],
  certificateDocs: Document[]
): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const doc of explicitActivities) {
    const ts =
      toIsoString(doc.createdAt) ?? toIsoString(doc.timestamp) ?? null;
    if (!ts) continue;
    const rawType = toStringValue(doc.type) ?? "general";
    const validType: ActivityItem["type"] =
      rawType === "submission" ||
      rawType === "mentor_assigned" ||
      rawType === "mentor_feedback" ||
      rawType === "milestone_updated" ||
      rawType === "team_discussion" ||
      rawType === "achievement"
        ? rawType
        : "general";
    items.push({
      id: `act-${doc._id.toString()}`,
      type: validType,
      title: toStringValue(doc.title) ?? "Research Activity",
      description:
        toStringValue(doc.description) ??
        toStringValue(doc.message) ??
        "Updated workspace record",
      timestamp: ts,
    });
  }

  for (const sub of submissionDocs) {
    const status = (toStringValue(sub.status) ?? "").toLowerCase();
    const isDraft = status === "draft";
    const ts = isDraft
      ? toIsoString(sub.updatedAt) ?? toIsoString(sub.createdAt)
      : toIsoString(sub.submittedAt) ?? toIsoString(sub.createdAt);
    if (!ts) continue;
    items.push({
      id: `sub-${sub._id.toString()}`,
      type: "submission",
      title: isDraft ? "Research draft saved" : "Research proposal submitted",
      description:
        toStringValue(sub.projectTitle) ??
        toStringValue(sub.title) ??
        toStringValue(sub.topic) ??
        (isDraft ? "Draft proposal updated" : "Research submission recorded"),
      timestamp: ts,
    });
  }

  for (const assign of assignmentDocs) {
    const ts = toIsoString(assign.assignedAt) ?? toIsoString(assign.createdAt);
    if (!ts) continue;
    const mentor = toStringValue(assign.mentorName);
    items.push({
      id: `assign-${assign._id.toString()}`,
      type: "mentor_assigned",
      title: "Mentor assigned",
      description: mentor
        ? `${mentor} assigned as your research mentor`
        : "A mentor was assigned to your project",
      timestamp: ts,
    });
  }

  for (const prog of progressDocs) {
    const ts = toIsoString(prog.updatedAt) ?? toIsoString(prog.createdAt);
    if (!ts) continue;
    const hasFeedback = Boolean(toStringValue(prog.mentorFeedback));
    items.push({
      id: `prog-${prog._id.toString()}`,
      type: hasFeedback ? "mentor_feedback" : "milestone_updated",
      title: hasFeedback
        ? "Mentor feedback received"
        : "Project milestone updated",
      description:
        toStringValue(prog.mentorFeedback) ??
        toStringValue(prog.summary) ??
        toStringValue(prog.projectTitle) ??
        "Project progress updated",
      timestamp: ts,
    });
  }

  for (const msg of messageDocs) {
    const ts = toIsoString(msg.createdAt) ?? toIsoString(msg.sentAt);
    if (!ts) continue;
    items.push({
      id: `msg-${msg._id.toString()}`,
      type: "team_discussion",
      title: "Team discussion activity",
      description:
        toStringValue(msg.subject) ??
        toStringValue(msg.content) ??
        "New message in team collaboration",
      timestamp: ts,
    });
  }

  for (const cert of certificateDocs) {
    const ts = toIsoString(cert.issuedAt) ?? toIsoString(cert.createdAt);
    if (!ts) continue;
    items.push({
      id: `cert-${cert._id.toString()}`,
      type: "achievement",
      title: "Certificate awarded",
      description:
        toStringValue(cert.title) ?? "Research achievement recorded",
      timestamp: ts,
    });
  }

  return items
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 8);
}

export async function getStudentDashboardData(
  student: AuthenticatedStudent
): Promise<StudentDashboardData> {
  const client = await clientPromise;
  const db = client.db("sead");

  const collectionsMeta = await db
    .listCollections({}, { nameOnly: true })
    .toArray();
  const existingCollections = new Set(collectionsMeta.map((c) => c.name));

  const candidates = buildStudentIdCandidates(student.id);
  const filter = buildStudentFilter(candidates);

  const fetchCollection = async (name: string, limit = 50) => {
    if (!existingCollections.has(name)) return [] as Document[];
    return db
      .collection(name)
      .find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(limit)
      .toArray();
  };

  const countCollection = async (name: string) => {
    if (!existingCollections.has(name)) return 0;
    return db.collection(name).countDocuments(filter);
  };

  const countSubmissions = async () => {
    if (!existingCollections.has("research_submissions")) return 0;
    return db.collection("research_submissions").countDocuments({
      $and: [filter, { status: { $ne: "draft" } }],
    });
  };

  const [
    projectDocs,
    projectCount,
    submissionDocs,
    submissionCount,
    assignmentDocs,
    progressDocs,
    certificateDocs,
    certificateCount,
    notificationDocs,
    messageDocs,
    activityDocs,
    taskDocs,
  ] = await Promise.all([
    fetchCollection("projects", 20),
    countCollection("projects"),
    fetchCollection("research_submissions", 10),
    countSubmissions(),
    fetchCollection("mentor_assignments", 10),
    fetchCollection("progress_reports", 10),
    fetchCollection("certificates", 10),
    countCollection("certificates"),
    fetchCollection("notifications", 15),
    fetchCollection("messages", 10),
    fetchCollection("activities", 10),
    fetchCollection("tasks", 20),
  ]);

  const mentorNameMap = await resolveMentorNames(
    db,
    existingCollections,
    projectDocs,
    assignmentDocs
  );

  // Map projectId -> mentorName from mentor_assignments if available
  const projectMentorMap = new Map<string, string>();
  for (const assign of assignmentDocs) {
    const pId = toStringValue(assign.projectId);
    const mName =
      toStringValue(assign.mentorName) ??
      (toStringValue(assign.mentorId)
        ? mentorNameMap.get(toStringValue(assign.mentorId)!) ?? null
        : null);
    if (pId && mName) {
      projectMentorMap.set(pId, mName);
    }
  }

  const ongoingProjects: OngoingProjectItem[] = projectDocs
    .filter((doc) => {
      const status = (toStringValue(doc.status) ?? "").toLowerCase();
      return status !== "archived" && status !== "cancelled";
    })
    .slice(0, 6)
    .map((doc) => {
      const id = doc._id.toString();
      const mentorId = toStringValue(doc.mentorId);
      const mentorName =
        toStringValue(doc.mentorName) ??
        (mentorId ? mentorNameMap.get(mentorId) ?? null : null) ??
        projectMentorMap.get(id) ??
        null;

      return {
        id,
        title: toStringValue(doc.title) ?? "Untitled Research Project",
        domain:
          toStringValue(doc.domain) ??
          toStringValue(doc.researchDomain) ??
          "General Research",
        status: toStringValue(doc.status) ?? "Active",
        completionPercentage:
          toClampedPercentage(doc.completionPercentage) ??
          toClampedPercentage(doc.progress),
        mentorName,
        updatedAt: toIsoString(doc.updatedAt) ?? toIsoString(doc.createdAt),
      };
    });

  const teammates = extractTeammateKeys(projectDocs, student.id);

  const upcomingTasks: UpcomingTaskItem[] = taskDocs
    .filter((doc) => {
      const status = (toStringValue(doc.status) ?? "pending").toLowerCase();
      return status !== "completed" && status !== "done";
    })
    .sort((a, b) => {
      const aDue = toIsoString(a.dueDate);
      const bDue = toIsoString(b.dueDate);
      if (!aDue && !bDue) return 0;
      if (!aDue) return 1;
      if (!bDue) return -1;
      return new Date(aDue).getTime() - new Date(bDue).getTime();
    })
    .slice(0, 6)
    .map((doc) => ({
      id: doc._id.toString(),
      title: toStringValue(doc.title) ?? "Research Task",
      category: toStringValue(doc.category) ?? "Research",
      projectTitle: toStringValue(doc.projectTitle),
      dueDate: toIsoString(doc.dueDate),
      status: toStringValue(doc.status) ?? "Pending",
      priority: toStringValue(doc.priority),
    }));

  const notifications: NotificationItem[] = notificationDocs
    .slice(0, 8)
    .map((doc) => ({
      id: doc._id.toString(),
      title: toStringValue(doc.title) ?? "Notification",
      message:
        toStringValue(doc.message) ??
        toStringValue(doc.description) ??
        "Update in your SEAD workspace",
      read: doc.read === true || doc.isRead === true,
      createdAt: toIsoString(doc.createdAt),
      href: toStringValue(doc.href),
    }));

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return {
    student,
    stats: {
      myProjects: projectCount,
      teamMembers: teammates.size,
      submissions: submissionCount,
      achievements: certificateCount,
    },
    progress: buildProgressSummary(progressDocs, projectDocs),
    ongoingProjects,
    recentActivities: buildActivities(
      activityDocs,
      submissionDocs,
      assignmentDocs,
      progressDocs,
      messageDocs,
      certificateDocs
    ),
    upcomingTasks,
    notifications,
    unreadNotificationsCount,
  };
}
