export interface AuthenticatedStudent {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  institution: string | null;
  role: "student";
  avatarUrl: string | null;
}

export interface DashboardStats {
  myProjects: number;
  teamMembers: number;
  submissions: number;
  achievements: number;
}

export type MilestoneKey =
  | "problem_definition"
  | "literature_review"
  | "implementation"
  | "report_submission";

export interface ProjectMilestoneItem {
  key: MilestoneKey;
  label: string;
  progress: number | null;
  status: string | null;
  updatedAt: string | null;
}

export interface ProjectProgressSummary {
  hasData: boolean;
  overallProgress: number | null;
  projectTitle: string | null;
  milestones: ProjectMilestoneItem[];
}

export interface OngoingProjectItem {
  id: string;
  title: string;
  domain: string;
  status: string;
  completionPercentage: number | null;
  mentorName: string | null;
  updatedAt: string | null;
}

export interface ActivityItem {
  id: string;
  type:
    | "submission"
    | "mentor_assigned"
    | "mentor_feedback"
    | "milestone_updated"
    | "team_discussion"
    | "achievement"
    | "general";
  title: string;
  description: string;
  timestamp: string;
}

export interface UpcomingTaskItem {
  id: string;
  title: string;
  category: string;
  projectTitle: string | null;
  dueDate: string | null;
  status: string;
  priority: string | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string | null;
  href: string | null;
}

export interface StudentDashboardData {
  student: AuthenticatedStudent;
  stats: DashboardStats;
  progress: ProjectProgressSummary;
  ongoingProjects: OngoingProjectItem[];
  recentActivities: ActivityItem[];
  upcomingTasks: UpcomingTaskItem[];
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
}
