export type SeadUserRole =
  | "admin"
  | "student"
  | "faculty"
  | "researcher"
  | "mentor"
  | "college"
  | "industry_expert";

export const ADMIN_CREATABLE_ROLES: ReadonlyArray<{
  value: SeadUserRole;
  label: string;
}> = [
  { value: "student", label: "Student" },
  { value: "faculty", label: "Faculty" },
  { value: "researcher", label: "Researcher" },
  { value: "mentor", label: "Mentor" },
  { value: "college", label: "College" },
  { value: "industry_expert", label: "Industry Expert" },
  { value: "admin", label: "Administrator" },
];

export const ROLE_LABELS: Record<string, string> = {
  admin: "Platform Admin",
  student: "Student",
  faculty: "Faculty",
  researcher: "Researcher",
  mentor: "Mentor",
  college: "College",
  industry_expert: "Industry Expert",
};

export interface AuthenticatedAdmin {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  institution: string | null;
  role: "admin";
  avatarUrl: string | null;
  createdAt: string | null;
}

export interface KpiStat {
  count: number;
  changePercent: number | null;
  currentMonthCount: number;
  previousMonthCount: number;
}

export interface AdminDashboardStats {
  totalUsers: KpiStat;
  students: KpiStat;
  faculty: KpiStat;
  researchers: KpiStat;
  institutions: KpiStat;
  mentorsCount: number;
  collegesCount: number;
  industryExpertsCount: number;
  adminsCount: number;
}

/* ---------- Chart 1: User Distribution (Doughnut) ---------- */
export interface UserDistributionItem {
  role: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

/* ---------- Chart 2: Research Project Status (Doughnut) ---------- */
export type ProjectChartStatusBucket =
  | "Active"
  | "Pending Approval"
  | "Completed"
  | "Rejected";

export interface ProjectChartStatusItem {
  status: ProjectChartStatusBucket;
  count: number;
  percentage: number;
  color: string;
}

/* Legacy status bucket retained for project management utilities */
export type ProjectStatusBucket =
  | "Ongoing"
  | "Completed"
  | "Under Review"
  | "On Hold"
  | "Rejected";

export interface ProjectStatusItem {
  status: ProjectStatusBucket;
  count: number;
  percentage: number;
  color: string;
}

/* ---------- Chart 3: Paper Submission Trends (Line) ---------- */
export type TrendRange = "6m" | "12m" | "year";

export interface SubmissionTrendPoint {
  key: string;
  label: string;
  count: number;
  submissions: number;
  publications: number;
}

/* ---------- Chart 4: Submission Approval Status (Bar) ---------- */
export type ApprovalBucket =
  | "Approved"
  | "Pending"
  | "Under Review"
  | "Revision Required"
  | "Rejected";

export interface ApprovalStatusChartItem {
  status: ApprovalBucket;
  count: number;
  color: string;
}

/* ---------- Chart 5: Institution-wise Research Activity (Horizontal Bar) ---------- */
export interface InstitutionActivityItem {
  institution: string;
  shortName: string;
  projects: number;
  submissions: number;
  total: number;
}

/* ---------- Chart 6: Research Domain Distribution (Pie) ---------- */
export type DomainCategory =
  | "Artificial Intelligence"
  | "Healthcare"
  | "Data Science"
  | "Agriculture"
  | "Engineering"
  | "Others";

export interface DomainDistributionItem {
  domain: DomainCategory;
  count: number;
  percentage: number;
  color: string;
}

export interface PublicationOutcomes {
  publishedPapers: number;
  pendingApprovals: number;
}

export type AdminActivityType =
  | "institution_registered"
  | "paper_submitted"
  | "project_approved"
  | "project_created"
  | "user_registered"
  | "reviewer_assigned"
  | "paper_published"
  | "submission_rejected"
  | "submission_approved"
  | "revision_requested"
  | "submission_created"
  | "team_activity"
  | "admin_action";

export interface AdminActivityItem {
  id: string;
  type: AdminActivityType;
  title: string;
  description: string;
  subject: string | null;
  actorName: string | null;
  timestamp: string;
  href: string | null;
}

export type ApprovalItemSource = "research_submission" | "paper" | "project";

export interface PendingApprovalItem {
  id: string;
  source: ApprovalItemSource;
  sourceLabel: string;
  title: string;
  domain: string | null;
  status: string;
  submitterName: string | null;
  referenceId: string | null;
  submittedAt: string | null;
  href: string;
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  category: string;
  createdAt: string | null;
  href: string | null;
}

export interface AdminDashboardData {
  admin: AuthenticatedAdmin;
  syncedAt: string;
  stats: AdminDashboardStats;
  userDistribution: {
    total: number;
    items: UserDistributionItem[];
  };
  projectStatusChart: {
    total: number;
    items: ProjectChartStatusItem[];
  };
  projectStatuses: {
    total: number;
    items: ProjectStatusItem[];
  };
  submissionTrend: {
    range: TrendRange;
    year: number;
    availableYears: number[];
    totalInRange: number;
    totalSubmissions: number;
    totalPublications: number;
    points: SubmissionTrendPoint[];
  };
  approvalStatusChart: {
    total: number;
    items: ApprovalStatusChartItem[];
  };
  institutionActivity: {
    totalProjects: number;
    totalSubmissions: number;
    items: InstitutionActivityItem[];
  };
  domainDistribution: {
    total: number;
    items: DomainDistributionItem[];
  };
  publicationOutcomes: PublicationOutcomes;
  recentActivities: AdminActivityItem[];
  totalActivitiesCount: number;
  pendingApprovals: PendingApprovalItem[];
  pendingApprovalsCount: number;
  notifications: AdminNotificationItem[];
  unreadNotificationsCount: number;
}

export interface AdminUserRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  institution: string | null;
  role: string;
  isActive: boolean;
  avatarUrl: string | null;
  createdAt: string | null;
  submissionsCount?: number;
  teamsCount?: number;
}

export interface AdminInstitutionRecord {
  id: string;
  name: string;
  location: string | null;
  type: string;
  status: "Verified" | "Pending" | "Suspended";
  contactEmail: string | null;
  usersCount: number;
  projectsCount: number;
  source: "collection" | "users";
  createdAt: string | null;
}

export interface AdminProjectRecord {
  id: string;
  title: string;
  domain: string;
  status: string;
  institution: string | null;
  ownerName: string | null;
  completionPercentage: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AdminPaperRecord {
  id: string;
  title: string;
  authors: string;
  domain: string;
  journal: string | null;
  status: string;
  submissionId: string | null;
  submittedAt: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface AdminSubmissionListItem {
  id: string;
  source: ApprovalItemSource;
  sourceLabel: string;
  referenceId: string | null;
  title: string;
  domain: string;
  projectType: string | null;
  status: string;
  submitterName: string | null;
  submitterEmail: string | null;
  institution: string | null;
  submittedAt: string | null;
  updatedAt: string | null;
  reviewedAt: string | null;
  reviewComments: string | null;
  hasDocument: boolean;
}

export interface AdminSubmissionDetail extends AdminSubmissionListItem {
  problemStatement: string | null;
  proposedSolution: string | null;
  expectedImpact: string | null;
  abstract: string | null;
  authors: string | null;
  journal: string | null;
  researchInformation: Record<string, string>;
  collaboratorPreferences: {
    collaborationType?: string;
    requiredCollaboratorsCount?: number;
    preferredMentorExpertise?: string;
    requiredTechnicalSkills?: string;
  } | null;
  projectPreferences: {
    expectedDuration?: string;
    preferredStartDate?: string;
    expectedCompletionDate?: string;
    workingMode?: string;
    engagementType?: string;
  } | null;
  documents: Array<{
    fileId: string;
    fileName: string;
    fileSize: number;
    category: string;
  }>;
  decisionHistory: Array<{
    decision: string;
    adminName: string;
    adminId: string;
    comments: string | null;
    decidedAt: string;
  }>;
}

export interface AdminReviewerRecord {
  id: string;
  userId: string | null;
  fullName: string;
  email: string;
  institution: string | null;
  specialization: string;
  assignedCount: number;
  completedCount: number;
  status: "Active" | "Busy" | "Inactive";
  createdAt: string | null;
}

export interface AdminSettingsData {
  platformName: string;
  supportEmail: string;
  allowSelfRegistration: boolean;
  requireEmailVerification: boolean;
  autoAssignReviewers: boolean;
  maxUploadSizeMb: number;
  maintenanceMode: boolean;
  defaultSubmissionNotice: string;
  updatedAt: string | null;
  updatedByName: string | null;
}

export interface AdminSearchResult {
  id: string;
  type: "user" | "project" | "paper" | "submission" | "institution";
  title: string;
  subtitle: string;
  href: string;
}

export interface AdminReportsData {
  roleDistribution: Array<{ role: string; label: string; count: number }>;
  domainDistribution: Array<{ domain: string; count: number }>;
  submissionStatusDistribution: Array<{ status: string; count: number }>;
  totals: {
    users: number;
    institutions: number;
    projects: number;
    papers: number;
    submissions: number;
    teams: number;
    reviewers: number;
    publishedPapers: number;
    pendingApprovals: number;
  };
  generatedAt: string;
}
