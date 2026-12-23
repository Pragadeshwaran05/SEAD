export type TeamCollabSection =
  | "my-teams"
  | "team-members"
  | "team-chat"
  | "assigned-tasks"
  | "shared-documents"
  | "team-activity"
  | "meetings-calendar"
  | "task-management";

export const TEAM_VISIBILITIES = ["Private", "Invitation Only"] as const;
export type TeamVisibility = (typeof TEAM_VISIBILITIES)[number];

export const MAX_MEMBERS_OPTIONS = [2, 3, 4, 5, 6, 8, 10, 12] as const;

export const TEAM_STATUSES = [
  "Active",
  "Under Review",
  "Completed",
  "Archived",
] as const;

export type TeamStatus = (typeof TEAM_STATUSES)[number];

export const TEAM_ROLES = [
  "Team Leader",
  "Research Member",
  "Technical Member",
  "Documentation Member",
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export const TASK_STATUSES = [
  "To Do",
  "In Progress",
  "Submitted",
  "Completed",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const DOCUMENT_CATEGORIES = [
  "Research Papers",
  "Literature Review",
  "Datasets",
  "Project Reports",
  "Presentations",
  "Final Submission",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const MEETING_MODES = ["Online", "Offline"] as const;
export type MeetingMode = (typeof MEETING_MODES)[number];

export const MEETING_STATUSES = [
  "Scheduled",
  "Completed",
  "Cancelled",
] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const TEAM_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const TEAM_DOCUMENT_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".csv",
  ".jpg",
  ".jpeg",
  ".png",
] as const;

export const TEAM_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "image/jpeg",
  "image/png",
]);

export interface LinkableProjectOption {
  id: string;
  source: "project" | "submission";
  title: string;
  domain: string;
  status: string;
  summary: string;
}

export interface TeamSummary {
  id: string;
  teamCode: string;
  name: string;
  projectId: string | null;
  projectTitle: string;
  researchDomain: string;
  status: TeamStatus;
  leaderId: string;
  leaderName: string;
  description: string;
  objectives: string;
  maxMembers: number;
  visibility: TeamVisibility;
  joinRequestsEnabled: boolean;
  memberCount: number;
  unreadChatCount: number;
  startDate: string;
  createdAt: string;
}

export interface TeamJoinRequestItem {
  id: string;
  teamId: string;
  userId: string;
  userName: string;
  userEmail: string;
  institution: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  reviewedAt: string | null;
}

export interface TeamInvitationItem {
  id: string;
  teamId: string;
  codeHint: string;
  expiresAt: string;
  createdByName: string;
  createdAt: string;
  isActive: boolean;
}

export interface JoinTeamPreview {
  teamId: string;
  teamCode: string;
  name: string;
  projectTitle: string;
  researchDomain: string;
  leaderName: string;
  memberCount: number;
  maxMembers: number;
  availableSeats: number;
  description: string;
  status: TeamStatus;
  visibility: TeamVisibility;
  joinRequestsEnabled: boolean;
  alreadyMember: boolean;
  hasPendingRequest: boolean;
}

export interface TeamMemberItem {
  id: string;
  teamId: string;
  userId: string | null;
  email: string;
  fullName: string;
  institution: string;
  department: string;
  skills: string[];
  role: TeamRole;
  joinedAt: string;
  status: "active" | "invited";
}

export interface TaskCommentItem {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface TeamTaskItem {
  id: string;
  teamId: string;
  projectId: string | null;
  projectTitle: string;
  title: string;
  description: string;
  assignedToUserId: string | null;
  assignedToEmail: string | null;
  assignedToName: string;
  assignedByUserId: string;
  assignedByName: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string | null;
  dueDate: string | null;
  submissionNotes: string | null;
  submissionFileId: string | null;
  submissionFileName: string | null;
  feedback: string | null;
  comments: TaskCommentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersionItem {
  version: number;
  fileId: string;
  fileName: string;
  fileSize: number;
  uploadedByName: string;
  uploadedAt: string;
}

export interface SharedDocumentItem {
  id: string;
  teamId: string;
  title: string;
  category: DocumentCategory;
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  version: number;
  versions: DocumentVersionItem[];
  uploadedByUserId: string;
  uploadedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMessageItem {
  id: string;
  teamId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  replyToMessageId: string | null;
  replyToPreview: string | null;
  attachment: {
    documentId: string;
    fileId: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  } | null;
  readByIds: string[];
  createdAt: string;
}

export interface TeamMeetingItem {
  id: string;
  teamId: string;
  title: string;
  description: string;
  agenda: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: MeetingMode;
  meetingLink: string | null;
  location: string | null;
  participants: string[];
  reminderMinutes: number | null;
  status: MeetingStatus;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
}

export interface TeamAnnouncementItem {
  id: string;
  teamId: string;
  title: string;
  message: string;
  priority: "Normal" | "Important";
  postedByUserId: string;
  postedByName: string;
  createdAt: string;
}

export interface TeamActivityItem {
  id: string;
  teamId: string;
  type:
    | "task_created"
    | "task_assigned"
    | "task_completed"
    | "task_submitted"
    | "document_uploaded"
    | "meeting_scheduled"
    | "meeting_completed"
    | "announcement_posted"
    | "project_status_changed"
    | "mentor_feedback"
    | "member_joined";
  title: string;
  description: string;
  actorName: string;
  createdAt: string;
}

export interface TeamStats {
  totalTasks: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

export interface SelectedTeamWorkspace {
  team: TeamSummary;
  myRole: TeamRole;
  isLeader: boolean;
  stats: TeamStats;
  members: TeamMemberItem[];
  joinRequests: TeamJoinRequestItem[];
  invitations: TeamInvitationItem[];
  tasks: TeamTaskItem[];
  documents: SharedDocumentItem[];
  messages: TeamMessageItem[];
  meetings: TeamMeetingItem[];
  announcements: TeamAnnouncementItem[];
  activities: TeamActivityItem[];
  linkedProject: LinkableProjectOption | null;
}

export interface TeamCollaborationInitialData {
  teams: TeamSummary[];
  selectedWorkspace: SelectedTeamWorkspace | null;
  linkableProjects: LinkableProjectOption[];
  domains: string[];
}
