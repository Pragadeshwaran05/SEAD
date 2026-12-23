import { ObjectId, type Db, type Document } from "mongodb";
import clientPromise from "@/lib/mongodb";
import type { AuthenticatedStudent } from "@/lib/student-types";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import {
  DOCUMENT_CATEGORIES,
  MEETING_MODES,
  MEETING_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TEAM_ROLES,
  TEAM_STATUSES,
  TEAM_VISIBILITIES,
  type DocumentCategory,
  type JoinTeamPreview,
  type LinkableProjectOption,
  type MeetingMode,
  type MeetingStatus,
  type SelectedTeamWorkspace,
  type SharedDocumentItem,
  type TaskCommentItem,
  type TaskPriority,
  type TaskStatus,
  type TeamActivityItem,
  type TeamAnnouncementItem,
  type TeamCollaborationInitialData,
  type TeamInvitationItem,
  type TeamJoinRequestItem,
  type TeamMeetingItem,
  type TeamMemberItem,
  type TeamMessageItem,
  type TeamRole,
  type TeamStats,
  type TeamStatus,
  type TeamSummary,
  type TeamTaskItem,
  type TeamVisibility,
} from "@/lib/team-types";

function str(val: unknown): string {
  return typeof val === "string" ? val : "";
}

function iso(val: unknown): string {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date(0).toISOString();
}

function isoOrNull(val: unknown): string | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return null;
}

function toIdStr(val: unknown): string | null {
  if (val instanceof ObjectId) return val.toString();
  if (typeof val === "string" && val.trim()) return val.trim();
  return null;
}

export async function assertTeamMembership(
  teamId: string,
  student: AuthenticatedStudent
): Promise<{
  db: Db;
  teamDoc: Document;
  myMemberDoc: Document | null;
  myRole: TeamRole;
  isLeader: boolean;
}> {
  if (!ObjectId.isValid(teamId)) {
    throw new Error("INVALID_TEAM_ID");
  }

  const client = await clientPromise;
  const db = client.db("sead");
  const teamObjId = new ObjectId(teamId);
  const studentObjId = new ObjectId(student.id);
  const emailLower = student.email.toLowerCase();

  const teamDoc = await db.collection("teams").findOne({ _id: teamObjId });
  if (!teamDoc) {
    throw new Error("TEAM_NOT_FOUND");
  }

  const myMemberDoc = await db.collection("team_members").findOne({
    teamId: teamObjId,
    $or: [{ userId: studentObjId }, { email: emailLower }],
  });

  const isLeaderByTeam =
    toIdStr(teamDoc.leaderId) === student.id ||
    myMemberDoc?.role === "Team Leader";

  if (!myMemberDoc && !isLeaderByTeam) {
    throw new Error("FORBIDDEN_TEAM_ACCESS");
  }

  // Link userId if member was initially invited by email before logging in
  if (myMemberDoc && !myMemberDoc.userId) {
    await db.collection("team_members").updateOne(
      { _id: myMemberDoc._id },
      {
        $set: {
          userId: studentObjId,
          fullName: student.fullName,
          institution: student.institution ?? myMemberDoc.institution ?? "",
          status: "active",
        },
      }
    );
  }

  const roleCandidate = str(myMemberDoc?.role);
  const myRole: TeamRole = (TEAM_ROLES as readonly string[]).includes(
    roleCandidate
  )
    ? (roleCandidate as TeamRole)
    : isLeaderByTeam
    ? "Team Leader"
    : "Research Member";

  return {
    db,
    teamDoc,
    myMemberDoc,
    myRole,
    isLeader: isLeaderByTeam,
  };
}

export async function logTeamActivity(
  db: Db,
  params: {
    teamId: ObjectId;
    type: TeamActivityItem["type"];
    title: string;
    description: string;
    actorUserId: ObjectId;
    actorName: string;
  }
) {
  await db.collection("team_activities").insertOne({
    teamId: params.teamId,
    type: params.type,
    title: params.title,
    description: params.description,
    actorUserId: params.actorUserId,
    actorName: params.actorName,
    createdAt: new Date(),
  });
}

export async function getLinkableProjectsForStudent(
  db: Db,
  student: AuthenticatedStudent
): Promise<LinkableProjectOption[]> {
  const studentObjId = new ObjectId(student.id);
  const candidates = [studentObjId, student.id];

  const [projects, submissions] = await Promise.all([
    db
      .collection("projects")
      .find({
        $or: [
          { studentId: { $in: candidates } },
          { userId: { $in: candidates } },
          { ownerId: { $in: candidates } },
          { memberIds: { $in: candidates } },
        ],
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(25)
      .toArray(),
    db
      .collection("research_submissions")
      .find({
        studentId: { $in: candidates },
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(25)
      .toArray(),
  ]);

  const options: LinkableProjectOption[] = [];

  for (const doc of projects) {
    options.push({
      id: doc._id.toString(),
      source: "project",
      title: str(doc.title) || "Untitled Project",
      domain:
        str(doc.domain) || str(doc.researchDomain) || "General Research",
      status: str(doc.status) || "Active",
      summary: str(doc.description) || str(doc.problemStatement) || "",
    });
  }

  for (const doc of submissions) {
    const title = str(doc.projectTitle);
    if (!title) continue;
    options.push({
      id: doc._id.toString(),
      source: "submission",
      title,
      domain: str(doc.researchDomain) || "General Research",
      status: str(doc.status) || "submitted",
      summary: str(doc.problemStatement) || "",
    });
  }

  return options;
}

function mapTeamSummary(
  doc: Document,
  leaderName: string,
  memberCount: number,
  unreadChatCount: number
): TeamSummary {
  const id = doc._id.toString();
  const statusCandidate = str(doc.status);
  const validStatus: TeamStatus = (TEAM_STATUSES as readonly string[]).includes(
    statusCandidate
  )
    ? (statusCandidate as TeamStatus)
    : "Active";

  const visCandidate = str(doc.visibility);
  const visibility: TeamVisibility = (
    TEAM_VISIBILITIES as readonly string[]
  ).includes(visCandidate)
    ? (visCandidate as TeamVisibility)
    : "Invitation Only";

  const rawMax = typeof doc.maxMembers === "number" ? doc.maxMembers : 6;

  return {
    id,
    teamCode: str(doc.teamCode) || `TEAM-${id.slice(-6).toUpperCase()}`,
    name: str(doc.name) || str(doc.teamName) || "Research Team",
    projectId: toIdStr(doc.projectId ?? doc.researchProjectId),
    projectTitle: str(doc.projectTitle) || "Research Project",
    researchDomain: str(doc.researchDomain) || "General Research",
    status: validStatus,
    leaderId: toIdStr(doc.leaderId ?? doc.teamLeaderId) ?? "",
    leaderName,
    description: str(doc.description ?? doc.teamDescription),
    objectives: str(doc.objectives),
    maxMembers: Math.max(2, rawMax),
    visibility,
    joinRequestsEnabled: doc.joinRequestsEnabled !== false,
    memberCount: Math.max(1, memberCount),
    unreadChatCount,
    startDate: iso(doc.startDate ?? doc.createdAt),
    createdAt: iso(doc.createdAt),
  };
}

export async function getStudentTeamsList(
  db: Db,
  student: AuthenticatedStudent
): Promise<TeamSummary[]> {
  const studentObjId = new ObjectId(student.id);
  const emailLower = student.email.toLowerCase();

  const memberLinks = await db
    .collection("team_members")
    .find({
      $or: [{ userId: studentObjId }, { email: emailLower }],
    })
    .toArray();

  const teamIdsFromMembers = memberLinks
    .map((m) => m.teamId)
    .filter((id): id is ObjectId => id instanceof ObjectId);

  const teamDocs = await db
    .collection("teams")
    .find({
      $or: [{ leaderId: studentObjId }, { _id: { $in: teamIdsFromMembers } }],
    })
    .sort({ updatedAt: -1, createdAt: -1 })
    .toArray();

  if (teamDocs.length === 0) return [];

  const teamObjIds = teamDocs.map((t) => t._id);

  // Batch count members, leader names, and unread chat counts
  const leaderIds = Array.from(
    new Set(
      teamDocs
        .map((t) => toIdStr(t.leaderId))
        .filter((id): id is string => Boolean(id && ObjectId.isValid(id)))
    )
  ).map((id) => new ObjectId(id));

  const [allMembers, leaders, unreadMsgs] = await Promise.all([
    db
      .collection("team_members")
      .find({ teamId: { $in: teamObjIds } })
      .project({ teamId: 1 })
      .toArray(),
    leaderIds.length > 0
      ? db
          .collection("users")
          .find({ _id: { $in: leaderIds } })
          .project({ fullName: 1 })
          .toArray()
      : Promise.resolve([]),
    db
      .collection("messages")
      .find({
        teamId: { $in: teamObjIds },
        senderId: { $ne: studentObjId },
        readBy: { $ne: studentObjId },
      })
      .project({ teamId: 1 })
      .toArray(),
  ]);

  const memberCounts = new Map<string, number>();
  for (const m of allMembers) {
    const tid = toIdStr(m.teamId);
    if (tid) memberCounts.set(tid, (memberCounts.get(tid) ?? 0) + 1);
  }

  const leaderMap = new Map<string, string>();
  for (const u of leaders) {
    leaderMap.set(u._id.toString(), str(u.fullName) || "Team Leader");
  }

  const unreadCounts = new Map<string, number>();
  for (const msg of unreadMsgs) {
    const tid = toIdStr(msg.teamId);
    if (tid) unreadCounts.set(tid, (unreadCounts.get(tid) ?? 0) + 1);
  }

  return teamDocs.map((doc) => {
    const id = doc._id.toString();
    const leaderId = toIdStr(doc.leaderId ?? doc.teamLeaderId) ?? "";
    const resolvedLeaderName =
      str(doc.leaderName) || leaderMap.get(leaderId) || "Team Leader";
    return mapTeamSummary(
      doc,
      resolvedLeaderName,
      memberCounts.get(id) ?? 1,
      unreadCounts.get(id) ?? 0
    );
  });
}

function mapTaskDoc(doc: Document): TeamTaskItem {
  const statusRaw = str(doc.status);
  const status: TaskStatus = (TASK_STATUSES as readonly string[]).includes(
    statusRaw
  )
    ? (statusRaw as TaskStatus)
    : "To Do";

  const priorityRaw = str(doc.priority);
  const priority: TaskPriority = (
    TASK_PRIORITIES as readonly string[]
  ).includes(priorityRaw)
    ? (priorityRaw as TaskPriority)
    : "Medium";

  const commentsRaw = Array.isArray(doc.comments) ? doc.comments : [];
  const comments: TaskCommentItem[] = commentsRaw
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
    .map((c) => ({
      id: str(c.id) || new ObjectId().toString(),
      authorId: str(c.authorId),
      authorName: str(c.authorName) || "Member",
      text: str(c.text),
      createdAt: iso(c.createdAt),
    }));

  return {
    id: doc._id.toString(),
    teamId: toIdStr(doc.teamId) ?? "",
    projectId: toIdStr(doc.projectId),
    projectTitle: str(doc.projectTitle),
    title: str(doc.title) || "Untitled Task",
    description: str(doc.description),
    assignedToUserId: toIdStr(doc.assignedToUserId),
    assignedToEmail: typeof doc.assignedToEmail === "string" ? doc.assignedToEmail : null,
    assignedToName: str(doc.assignedToName) || "Unassigned",
    assignedByUserId: toIdStr(doc.assignedByUserId) ?? "",
    assignedByName: str(doc.assignedByName) || "Team Member",
    priority,
    status,
    startDate: isoOrNull(doc.startDate),
    dueDate: isoOrNull(doc.dueDate),
    submissionNotes: typeof doc.submissionNotes === "string" ? doc.submissionNotes : null,
    submissionFileId: typeof doc.submissionFileId === "string" ? doc.submissionFileId : null,
    submissionFileName: typeof doc.submissionFileName === "string" ? doc.submissionFileName : null,
    feedback: typeof doc.feedback === "string" ? doc.feedback : null,
    comments,
    createdAt: iso(doc.createdAt),
    updatedAt: iso(doc.updatedAt ?? doc.createdAt),
  };
}

export async function getSelectedTeamWorkspace(
  teamId: string,
  student: AuthenticatedStudent
): Promise<SelectedTeamWorkspace> {
  const { db, teamDoc, myRole, isLeader } = await assertTeamMembership(
    teamId,
    student
  );

  const teamObjId = teamDoc._id as ObjectId;
  const studentObjId = new ObjectId(student.id);

  const [
    memberDocs,
    taskDocs,
    docDocs,
    messageDocs,
    meetingDocs,
    announcementDocs,
    activityDocs,
    leaderUser,
    joinRequestDocs,
    invitationDocs,
  ] = await Promise.all([
    db
      .collection("team_members")
      .find({ teamId: teamObjId })
      .sort({ joinedAt: 1 })
      .toArray(),
    db
      .collection("tasks")
      .find({ teamId: teamObjId })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection("shared_documents")
      .find({ teamId: teamObjId })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray(),
    db
      .collection("messages")
      .find({ teamId: teamObjId })
      .sort({ createdAt: 1 })
      .limit(100)
      .toArray(),
    db
      .collection("meetings")
      .find({ teamId: teamObjId })
      .sort({ startDateTime: 1 })
      .toArray(),
    db
      .collection("announcements")
      .find({ teamId: teamObjId })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray(),
    db
      .collection("team_activities")
      .find({ teamId: teamObjId })
      .sort({ createdAt: -1 })
      .limit(40)
      .toArray(),
    teamDoc.leaderId instanceof ObjectId
      ? db
          .collection("users")
          .findOne(
            { _id: teamDoc.leaderId },
            { projection: { fullName: 1 } }
          )
      : Promise.resolve(null),
    isLeader
      ? db
          .collection("team_join_requests")
          .find({ teamId: teamObjId })
          .sort({ requestedAt: -1 })
          .limit(30)
          .toArray()
      : Promise.resolve([]),
    isLeader
      ? db
          .collection("team_invitations")
          .find({ teamId: teamObjId })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray()
      : Promise.resolve([]),
  ]);

  let linkedProject: LinkableProjectOption | null = null;
  if (teamDoc.projectId instanceof ObjectId) {
    const [projDoc, subDoc] = await Promise.all([
      db.collection("projects").findOne({ _id: teamDoc.projectId }),
      db.collection("research_submissions").findOne({ _id: teamDoc.projectId }),
    ]);
    if (projDoc) {
      linkedProject = {
        id: projDoc._id.toString(),
        source: "project",
        title: str(projDoc.title) || str(teamDoc.projectTitle),
        domain: str(projDoc.domain) || str(teamDoc.researchDomain),
        status: str(projDoc.status) || "Active",
        summary: str(projDoc.description) || str(projDoc.problemStatement),
      };
    } else if (subDoc) {
      linkedProject = {
        id: subDoc._id.toString(),
        source: "submission",
        title: str(subDoc.projectTitle) || str(teamDoc.projectTitle),
        domain: str(subDoc.researchDomain) || str(teamDoc.researchDomain),
        status: str(subDoc.status) || "submitted",
        summary: str(subDoc.problemStatement),
      };
    }
  }

  const members: TeamMemberItem[] = memberDocs.map((m) => {
    const roleRaw = str(m.role);
    const validRole: TeamRole = (TEAM_ROLES as readonly string[]).includes(
      roleRaw
    )
      ? (roleRaw as TeamRole)
      : "Research Member";
    return {
      id: m._id.toString(),
      teamId,
      userId: toIdStr(m.userId),
      email: str(m.email),
      fullName: str(m.fullName) || str(m.email),
      institution: str(m.institution) || "SEAD Member",
      department: str(m.department) || "Research",
      skills: Array.isArray(m.skills)
        ? m.skills.filter((s): s is string => typeof s === "string")
        : [],
      role: validRole,
      joinedAt: iso(m.joinedAt ?? m.createdAt),
      status: m.status === "invited" ? "invited" : "active",
    };
  });

  const tasks = taskDocs.map(mapTaskDoc);
  const nowMs = Date.now();
  const stats: TeamStats = {
    totalTasks: tasks.length,
    inProgress: tasks.filter(
      (t) => t.status === "In Progress" || t.status === "Submitted"
    ).length,
    completed: tasks.filter((t) => t.status === "Completed").length,
    overdue: tasks.filter((t) => {
      if (t.status === "Completed" || !t.dueDate) return false;
      const due = new Date(t.dueDate).getTime();
      return !Number.isNaN(due) && due < nowMs;
    }).length,
  };

  const documents: SharedDocumentItem[] = docDocs.map((d) => {
    const catRaw = str(d.category);
    const category: DocumentCategory = (
      DOCUMENT_CATEGORIES as readonly string[]
    ).includes(catRaw)
      ? (catRaw as DocumentCategory)
      : "Project Reports";

    const versionsRaw = Array.isArray(d.versions) ? d.versions : [];

    return {
      id: d._id.toString(),
      teamId,
      title: str(d.title) || str(d.fileName) || "Document",
      category,
      fileId: str(d.fileId),
      fileName: str(d.fileName) || "document",
      fileSize: typeof d.fileSize === "number" ? d.fileSize : 0,
      mimeType: str(d.mimeType) || "application/octet-stream",
      version: typeof d.version === "number" ? d.version : 1,
      versions: versionsRaw
        .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
        .map((v) => ({
          version: typeof v.version === "number" ? v.version : 1,
          fileId: str(v.fileId),
          fileName: str(v.fileName),
          fileSize: typeof v.fileSize === "number" ? v.fileSize : 0,
          uploadedByName: str(v.uploadedByName) || "Member",
          uploadedAt: iso(v.uploadedAt),
        })),
      uploadedByUserId: toIdStr(d.uploadedByUserId) ?? "",
      uploadedByName: str(d.uploadedByName) || "Member",
      createdAt: iso(d.createdAt),
      updatedAt: iso(d.updatedAt ?? d.createdAt),
    };
  });

  const messages: TeamMessageItem[] = messageDocs.map((m) => {
    const att =
      m.attachment && typeof m.attachment === "object"
        ? (m.attachment as Record<string, unknown>)
        : null;
    const readByIds = Array.isArray(m.readBy)
      ? m.readBy
          .map((id) => toIdStr(id))
          .filter((id): id is string => Boolean(id))
      : [];

    return {
      id: m._id.toString(),
      teamId,
      senderId: toIdStr(m.senderId) ?? "",
      senderName: str(m.senderName) || "Team Member",
      senderRole: str(m.senderRole) || "Member",
      content: str(m.content),
      replyToMessageId:
        typeof m.replyToMessageId === "string" ? m.replyToMessageId : null,
      replyToPreview:
        typeof m.replyToPreview === "string" ? m.replyToPreview : null,
      attachment: att
        ? {
            documentId: str(att.documentId),
            fileId: str(att.fileId),
            fileName: str(att.fileName),
            fileSize: typeof att.fileSize === "number" ? att.fileSize : 0,
            mimeType: str(att.mimeType),
          }
        : null,
      readByIds,
      createdAt: iso(m.createdAt),
    };
  });

  const unreadChatCount = messages.filter(
    (msg) => msg.senderId !== student.id && !msg.readByIds.includes(student.id)
  ).length;

  const meetings: TeamMeetingItem[] = meetingDocs.map((mt) => {
    const modeRaw = str(mt.mode);
    const mode: MeetingMode = (MEETING_MODES as readonly string[]).includes(
      modeRaw
    )
      ? (modeRaw as MeetingMode)
      : "Online";
    const statusRaw = str(mt.status);
    const status: MeetingStatus = (
      MEETING_STATUSES as readonly string[]
    ).includes(statusRaw)
      ? (statusRaw as MeetingStatus)
      : "Scheduled";

    return {
      id: mt._id.toString(),
      teamId,
      title: str(mt.title) || "Team Meeting",
      description: str(mt.description),
      agenda: str(mt.agenda),
      date: str(mt.date),
      startTime: str(mt.startTime),
      endTime: str(mt.endTime),
      mode,
      meetingLink:
        mode === "Online" && typeof mt.meetingLink === "string"
          ? mt.meetingLink
          : null,
      location: typeof mt.location === "string" ? mt.location : null,
      participants: Array.isArray(mt.participants)
        ? mt.participants.filter((p): p is string => typeof p === "string")
        : [],
      reminderMinutes:
        typeof mt.reminderMinutes === "number" ? mt.reminderMinutes : null,
      status,
      createdByUserId: toIdStr(mt.createdByUserId) ?? "",
      createdByName: str(mt.createdByName) || "Member",
      createdAt: iso(mt.createdAt),
    };
  });

  const announcements: TeamAnnouncementItem[] = announcementDocs.map((a) => ({
    id: a._id.toString(),
    teamId,
    title: str(a.title) || "Announcement",
    message: str(a.message),
    priority: a.priority === "Important" ? "Important" : "Normal",
    postedByUserId: toIdStr(a.postedByUserId) ?? "",
    postedByName: str(a.postedByName) || "Member",
    createdAt: iso(a.createdAt),
  }));

  const activities: TeamActivityItem[] = activityDocs.map((act) => ({
    id: act._id.toString(),
    teamId,
    type: (str(act.type) as TeamActivityItem["type"]) || "task_created",
    title: str(act.title) || "Team Update",
    description: str(act.description),
    actorName: str(act.actorName) || "Team Member",
    createdAt: iso(act.createdAt),
  }));

  const joinRequests: TeamJoinRequestItem[] = joinRequestDocs.map((req) => ({
    id: req._id.toString(),
    teamId,
    userId: toIdStr(req.userId) ?? "",
    userName: str(req.userName) || "Student",
    userEmail: str(req.userEmail),
    institution: str(req.institution) || "SEAD Student",
    message: str(req.message),
    status:
      req.status === "approved" || req.status === "rejected"
        ? req.status
        : "pending",
    requestedAt: iso(req.requestedAt),
    reviewedAt: isoOrNull(req.reviewedAt),
  }));

  const invitations: TeamInvitationItem[] = invitationDocs.map((inv) => ({
    id: inv._id.toString(),
    teamId,
    codeHint: str(inv.codeHint) || "SEAD-****",
    expiresAt: iso(inv.expiresAt),
    createdByName: str(inv.createdByName) || "Team Leader",
    createdAt: iso(inv.createdAt),
    isActive: inv.isActive === true,
  }));

  const team = mapTeamSummary(
    teamDoc,
    str(teamDoc.leaderName) || str(leaderUser?.fullName) || student.fullName,
    members.length,
    unreadChatCount
  );

  return {
    team,
    myRole,
    isLeader,
    stats,
    members,
    joinRequests,
    invitations,
    tasks,
    documents,
    messages,
    meetings,
    announcements,
    activities,
    linkedProject,
  };
}

export async function findTeamPreviewByQuery(
  rawQuery: string,
  student: AuthenticatedStudent
): Promise<JoinTeamPreview | null> {
  const q = rawQuery.trim();
  if (!q) return null;

  const client = await clientPromise;
  const db = client.db("sead");

  const filters: Record<string, unknown>[] = [
    { teamCode: q.toUpperCase() },
  ];
  if (ObjectId.isValid(q)) {
    filters.push({ _id: new ObjectId(q) });
  }

  const teamDoc = await db.collection("teams").findOne({ $or: filters });
  if (!teamDoc) return null;

  const teamObjId = teamDoc._id as ObjectId;
  const studentObjId = new ObjectId(student.id);
  const emailLower = student.email.toLowerCase();

  const [memberCount, existingMember, existingPending, leaderUser] =
    await Promise.all([
      db.collection("team_members").countDocuments({ teamId: teamObjId }),
      db.collection("team_members").findOne({
        teamId: teamObjId,
        $or: [{ userId: studentObjId }, { email: emailLower }],
      }),
      db.collection("team_join_requests").findOne({
        teamId: teamObjId,
        userId: studentObjId,
        status: "pending",
      }),
      teamDoc.leaderId instanceof ObjectId
        ? db
            .collection("users")
            .findOne(
              { _id: teamDoc.leaderId },
              { projection: { fullName: 1 } }
            )
        : Promise.resolve(null),
    ]);

  const summary = mapTeamSummary(
    teamDoc,
    str(teamDoc.leaderName) || str(leaderUser?.fullName) || "Team Leader",
    memberCount,
    0
  );

  // If Private and join requests disabled and user is not already a member, do not leak details
  if (
    summary.visibility === "Private" &&
    !summary.joinRequestsEnabled &&
    !existingMember
  ) {
    return null;
  }

  const availableSeats = Math.max(0, summary.maxMembers - summary.memberCount);

  return {
    teamId: summary.id,
    teamCode: summary.teamCode,
    name: summary.name,
    projectTitle: summary.projectTitle,
    researchDomain: summary.researchDomain,
    leaderName: summary.leaderName,
    memberCount: summary.memberCount,
    maxMembers: summary.maxMembers,
    availableSeats,
    description: summary.description,
    status: summary.status,
    visibility: summary.visibility,
    joinRequestsEnabled: summary.joinRequestsEnabled,
    alreadyMember: Boolean(existingMember),
    hasPendingRequest: Boolean(existingPending),
  };
}

export async function getInitialTeamCollaborationData(
  student: AuthenticatedStudent,
  requestedTeamId?: string | null
): Promise<TeamCollaborationInitialData> {
  const client = await clientPromise;
  const db = client.db("sead");

  const [teams, linkableProjects, domains] = await Promise.all([
    getStudentTeamsList(db, student),
    getLinkableProjectsForStudent(db, student),
    getConfiguredResearchDomains(),
  ]);

  let selectedWorkspace: SelectedTeamWorkspace | null = null;
  if (teams.length > 0) {
    const targetTeam =
      (requestedTeamId && teams.find((t) => t.id === requestedTeamId)) ||
      teams[0];
    selectedWorkspace = await getSelectedTeamWorkspace(targetTeam.id, student);
  }

  return {
    teams,
    selectedWorkspace,
    linkableProjects,
    domains,
  };
}
