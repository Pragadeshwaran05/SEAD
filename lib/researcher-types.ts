export interface AuthenticatedResearcher {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  institution: string | null;
  role: "researcher";
  avatarUrl: string | null;
  createdAt: string | null;
}

export type ResearcherProjectStatus =
  | "Draft"
  | "Active"
  | "Ongoing"
  | "Under Review"
  | "Completed"
  | "Archived";

export type ResearcherPaperStatus =
  | "Draft"
  | "Submitted"
  | "Under Initial Review"
  | "Under Peer Review"
  | "Revision Required"
  | "Resubmitted"
  | "Approved"
  | "Rejected"
  | "Published";

export const SUBMISSION_WORKFLOW_STATUSES: readonly ResearcherPaperStatus[] = [
  "Draft",
  "Submitted",
  "Under Initial Review",
  "Under Peer Review",
  "Revision Required",
  "Resubmitted",
  "Approved",
  "Rejected",
  "Published",
];

export interface FileAttachmentMeta {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  category:
    | "project_doc"
    | "paper_pdf"
    | "dataset"
    | "collaboration_doc"
    | "avatar";
  uploadedAt: string;
}

export interface ResearcherDashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  papersSubmitted: number;
  publishedPapers: number;
  pendingReviews: number;
  collaborations: number;
}

export interface ProjectProgressPoint {
  id: string;
  title: string;
  shortTitle: string;
  progress: number;
  status: string;
}

export interface MonthlyPaperTrendPoint {
  key: string;
  label: string;
  submitted: number;
  published: number;
}

export interface PublicationStatusSlice {
  status: string;
  count: number;
  color: string;
}

export interface ContributionPoint {
  metric: string;
  count: number;
  color: string;
}

export interface ResearcherActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  href: string | null;
}

export interface ResearcherDeadlineItem {
  id: string;
  title: string;
  kind: "Project" | "Submission" | "Meeting";
  dueDate: string;
  status: string;
  href: string;
}

export interface ResearcherNotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  read: boolean;
  createdAt: string | null;
  href: string | null;
}

export interface ResearcherProjectSummary {
  id: string;
  title: string;
  description: string;
  researchProblem: string;
  objectives: string;
  domain: string;
  keywords: string[];
  methodology: string;
  expectedOutcomes: string;
  startDate: string | null;
  expectedCompletionDate: string | null;
  status: string;
  progress: number;
  ownerId: string;
  ownerName: string;
  collaboratorCount: number;
  mentorName: string | null;
  documents: FileAttachmentMeta[];
  createdAt: string | null;
  updatedAt: string | null;
  isOwner: boolean;
}

export interface ResearcherPublicationItem {
  id: string;
  title: string;
  authors: string;
  journal: string;
  publicationDate: string | null;
  doi: string | null;
  publicationUrl: string | null;
  domain: string;
  projectId: string | null;
  projectTitle: string | null;
  fileId: string | null;
  fileName: string | null;
}

export interface ResearcherDashboardData {
  researcher: AuthenticatedResearcher;
  syncedAt: string;
  stats: ResearcherDashboardStats;
  projectProgressChart: ProjectProgressPoint[];
  monthlySubmissionTrend: MonthlyPaperTrendPoint[];
  publicationStatusDistribution: PublicationStatusSlice[];
  contributionChart: ContributionPoint[];
  recentActivities: ResearcherActivityItem[];
  upcomingDeadlines: ResearcherDeadlineItem[];
  recentNotifications: ResearcherNotificationItem[];
  unreadNotificationsCount: number;
  activeProjects: ResearcherProjectSummary[];
  recentPublications: ResearcherPublicationItem[];
}

export interface ResearcherPaperVersion {
  version: number;
  fileId: string;
  fileName: string;
  fileSize: number;
  notes: string | null;
  uploadedAt: string;
}

export interface ResearcherPaperItem {
  id: string;
  title: string;
  abstract: string;
  keywords: string[];
  domain: string;
  authors: string;
  references: string;
  projectId: string | null;
  projectTitle: string | null;
  status: ResearcherPaperStatus | string;
  submissionId: string | null;
  journal: string | null;
  doi: string | null;
  publicationUrl: string | null;
  currentVersion: number;
  versions: ResearcherPaperVersion[];
  latestFile: FileAttachmentMeta | null;
  submittedAt: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
  createdAt: string | null;
}

export interface ResearcherDatasetVersion {
  version: number;
  fileId: string;
  fileName: string;
  fileSize: number;
  notes: string | null;
  uploadedAt: string;
}

export interface ResearcherDatasetItem {
  id: string;
  title: string;
  description: string;
  category: string;
  keywords: string[];
  metadataNotes: string;
  projectId: string | null;
  projectTitle: string | null;
  visibility: "public" | "restricted";
  ownerId: string;
  ownerName: string;
  isOwner: boolean;
  currentVersion: number;
  versions: ResearcherDatasetVersion[];
  latestFile: FileAttachmentMeta | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SubmissionHistoryEntry {
  status: string;
  note: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
}

export interface ResearcherSubmissionItem {
  id: string;
  referenceId: string;
  paperId: string | null;
  paperTitle: string;
  domain: string;
  status: string;
  assignedReviewerName: string | null;
  submittedAt: string | null;
  updatedAt: string | null;
  fileId: string | null;
  fileName: string | null;
  revisionCount: number;
  history: SubmissionHistoryEntry[];
}

export interface ReviewerFeedbackItem {
  id: string;
  submissionId: string;
  paperId: string | null;
  paperTitle: string;
  reviewerName: string;
  reviewStatus: string;
  comments: string;
  revisionRequests: string | null;
  researcherResponse: string | null;
  respondedAt: string | null;
  feedbackDate: string;
}

export interface ResearcherTeamMember {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  institution: string | null;
  role: string;
  responsibility: string;
  contributionsCount: number;
  joinedAt: string | null;
}

export interface ResearcherCollaborationTeam {
  id: string;
  name: string;
  projectId: string;
  projectTitle: string;
  domain: string;
  description: string;
  isLeader: boolean;
  members: ResearcherTeamMember[];
  sharedDocuments: FileAttachmentMeta[];
  activities: Array<{
    id: string;
    title: string;
    description: string;
    actorName: string;
    createdAt: string;
  }>;
  createdAt: string | null;
}

export interface CollaborationInvitationItem {
  id: string;
  teamId: string;
  teamName: string;
  projectId: string;
  projectTitle: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  type: "invite" | "request";
  message: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

export interface ResearcherDirectoryItem {
  id: string;
  fullName: string;
  email: string;
  institution: string | null;
  department: string | null;
  researchInterests: string[];
}

export interface MentorCommunicationData {
  assignedMentor: {
    id: string;
    fullName: string;
    email: string;
    institution: string | null;
    specialization: string | null;
    projectTitle: string | null;
  } | null;
  messages: Array<{
    id: string;
    senderId: string;
    senderName: string;
    senderRole: string;
    content: string;
    attachment: FileAttachmentMeta | null;
    createdAt: string;
  }>;
  meetings: Array<{
    id: string;
    title: string;
    agenda: string;
    date: string;
    time: string;
    mode: "Online" | "In Person";
    meetingLink: string | null;
    status: string;
    createdAt: string;
  }>;
  projects: Array<{ id: string; title: string }>;
}

export interface ResearcherProfileData {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  institution: string;
  department: string;
  qualifications: string;
  researchInterests: string[];
  researchDomains: string[];
  orcidId: string;
  experience: string;
  biography: string;
  avatarUrl: string | null;
  stats: {
    projectsCount: number;
    papersCount: number;
    publicationsCount: number;
    datasetsCount: number;
    collaborationsCount: number;
  };
  publications: ResearcherPublicationItem[];
}

export interface ResearcherSettingsData {
  emailNotifications: boolean;
  collaborationAlerts: boolean;
  reviewerAlerts: boolean;
  deadlineReminders: boolean;
  profileVisibility: "public" | "institution" | "private";
  showEmailPublicly: boolean;
  showOrcidPublicly: boolean;
  twoFactorHintEnabled: boolean;
}
