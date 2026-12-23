"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  FolderKanban,
  Layers,
  MessageSquare,
  RefreshCw,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import type {
  ActivityItem,
  MilestoneKey,
  StudentDashboardData,
} from "@/lib/student-types";

const DEFAULT_MILESTONE_LABELS: ReadonlyArray<{
  key: MilestoneKey;
  label: string;
}> = [
  { key: "problem_definition", label: "Problem Definition" },
  { key: "literature_review", label: "Literature Review" },
  { key: "implementation", label: "Implementation" },
  { key: "report_submission", label: "Report & Submission" },
];

function formatDate(iso: string | null): string {
  if (!iso) return "Date unavailable";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelativeOrDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins >= 0 && diffMins < 60) {
    return diffMins <= 1 ? "Just now" : `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours >= 0 && diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getActivityVisual(type: ActivityItem["type"]) {
  switch (type) {
    case "submission":
      return {
        icon: FileText,
        badgeClass: "bg-[#E4EFEC] text-[#087F83]",
      };
    case "mentor_assigned":
      return {
        icon: UserCheck,
        badgeClass: "bg-[#F8EBCF] text-[#76500D]",
      };
    case "mentor_feedback":
      return {
        icon: Sparkles,
        badgeClass: "bg-[#E4EFEC] text-[#087F83]",
      };
    case "milestone_updated":
      return {
        icon: TrendingUp,
        badgeClass: "bg-[#E4EFEC] text-[#087F83]",
      };
    case "team_discussion":
      return {
        icon: MessageSquare,
        badgeClass: "bg-[#F8EBCF] text-[#76500D]",
      };
    case "achievement":
      return {
        icon: Award,
        badgeClass: "bg-[#F8EBCF] text-[#76500D]",
      };
    default:
      return {
        icon: Clock,
        badgeClass: "bg-[#E4EFEC] text-[#087F83]",
      };
  }
}

function getStatusBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes("complete") || normalized.includes("approved")) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (normalized.includes("review") || normalized.includes("pending")) {
    return "bg-[#F8EBCF] text-[#76500D] border-[#E5A52E]/40";
  }
  return "bg-[#E4EFEC] text-[#087F83] border-[#B9DAD5]";
}

export default function StudentDashboardClient({
  initialData,
}: {
  initialData: StudentDashboardData;
}) {
  const [data, setData] = useState<StudentDashboardData>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    try {
      const response = await fetch("/api/student/dashboard", {
        method: "GET",
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.data) {
        setError(payload.message || "Unable to refresh dashboard data.");
        return;
      }
      setData(payload.data as StudentDashboardData);
    } catch {
      setError("Network error while refreshing dashboard data.");
    } finally {
      setRefreshing(false);
    }
  }

  const statCards = [
    {
      label: "My Projects",
      value: data.stats.myProjects,
      helper: "Research initiatives",
      icon: FolderKanban,
      iconBg: "bg-[#E4EFEC] text-[#087F83]",
      borderAccent: "hover:border-[#087F83]",
    },
    {
      label: "Team Members",
      value: data.stats.teamMembers,
      helper: "Active collaborators",
      icon: Users,
      iconBg: "bg-[#F8EBCF] text-[#76500D]",
      borderAccent: "hover:border-[#E5A52E]",
    },
    {
      label: "Submissions",
      value: data.stats.submissions,
      helper: "Research proposals",
      icon: FileText,
      iconBg: "bg-[#E4EFEC] text-[#087F83]",
      borderAccent: "hover:border-[#087F83]",
    },
    {
      label: "Achievements",
      value: data.stats.achievements,
      helper: "Certificates earned",
      icon: Award,
      iconBg: "bg-[#F8EBCF] text-[#76500D]",
      borderAccent: "hover:border-[#E5A52E]",
    },
  ];

  const milestoneRows = DEFAULT_MILESTONE_LABELS.map((def) => {
    const matched = data.progress.milestones.find((m) => m.key === def.key);
    return {
      key: def.key,
      label: def.label,
      progress: matched?.progress ?? null,
      status: matched?.status ?? null,
    };
  });

  return (
    <>
      <StudentTopHeader
        title="Student Dashboard"
        subtitle="Track your research, collaborate with your team and grow your innovations."
        notifications={data.notifications}
        unreadCount={data.unreadNotificationsCount}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Error Banner (when refresh fails) */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle size={18} className="shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              Try Again
            </button>
          </div>
        )}

        {/* B. Welcome Banner */}
        <section
          aria-label="Welcome banner"
          className="relative overflow-hidden rounded-2xl bg-[#087F83] px-6 py-7 text-white shadow-md sm:px-8 sm:py-8"
        >
          {/* Subtle decorative shapes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 right-28 h-40 w-40 rounded-full bg-[#E5A52E]/20"
          />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#06676A] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#E4EFEC]">
                <Sparkles size={14} className="text-[#E5A52E]" />
                <span>SEAD Research Workspace</span>
              </div>

              <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Welcome back, {data.student.fullName}
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-[#E4EFEC] sm:text-base">
                {data.student.institution
                  ? `Explore problem statements, collaborate with mentors and peers at ${data.student.institution}, and move your research milestones forward.`
                  : "Explore problem statements, collaborate with mentors and peers, and move your research milestones forward."}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/student/submit-research"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-5 py-3 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <FilePlus2 size={18} />
                  <span>Submit New Research</span>
                  <ArrowRight size={16} />
                </Link>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
                >
                  <RefreshCw
                    size={16}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  <span>{refreshing ? "Refreshing..." : "Sync Data"}</span>
                </button>
              </div>
            </div>

            {/* Research-Themed Illustration */}
            <div
              aria-hidden="true"
              className="hidden shrink-0 md:flex md:items-center md:justify-center"
            >
              <svg
                width="210"
                height="156"
                viewBox="0 0 210 156"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-sm"
              >
                <rect
                  x="16"
                  y="14"
                  width="178"
                  height="128"
                  rx="18"
                  fill="#06676A"
                  stroke="#E4EFEC"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
                <rect
                  x="32"
                  y="30"
                  width="92"
                  height="12"
                  rx="6"
                  fill="#E4EFEC"
                  fillOpacity="0.9"
                />
                <rect
                  x="32"
                  y="50"
                  width="64"
                  height="8"
                  rx="4"
                  fill="#E4EFEC"
                  fillOpacity="0.45"
                />
                <rect
                  x="32"
                  y="74"
                  width="86"
                  height="52"
                  rx="10"
                  fill="#202B2F"
                />
                <path
                  d="M46 112L62 96L76 105L96 86L106 94"
                  stroke="#E5A52E"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="96" cy="86" r="4" fill="#FFFFFF" />
                <circle
                  cx="154"
                  cy="62"
                  r="24"
                  fill="#E5A52E"
                />
                <path
                  d="M145 62L151 68L164 55"
                  stroke="#202B2F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect
                  x="130"
                  y="98"
                  width="48"
                  height="10"
                  rx="5"
                  fill="#E4EFEC"
                  fillOpacity="0.75"
                />
                <rect
                  x="136"
                  y="114"
                  width="36"
                  height="8"
                  rx="4"
                  fill="#E4EFEC"
                  fillOpacity="0.4"
                />
              </svg>
            </div>
          </div>
        </section>

        {/* C. Dashboard Statistics */}
        <section aria-label="Dashboard statistics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.label}
                  className={`rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm transition ${card.borderAccent}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#536166]">
                        {card.label}
                      </p>
                      <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#202B2F]">
                        {card.value}
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                    >
                      <Icon size={22} />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-medium text-[#536166]">
                    {card.helper}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* D. Project Progress & E. Ongoing Projects */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* E. Ongoing Projects (7 columns on desktop) */}
          <section
            aria-labelledby="ongoing-projects-heading"
            className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F0] pb-4">
              <div>
                <h2
                  id="ongoing-projects-heading"
                  className="text-lg font-bold text-[#202B2F]"
                >
                  Ongoing Projects
                </h2>
                <p className="mt-0.5 text-xs text-[#536166]">
                  Active research projects linked to your SEAD account
                </p>
              </div>
              <Link
                href="/student/projects"
                className="inline-flex items-center gap-1 text-sm font-bold text-[#087F83] transition hover:text-[#06676A]"
              >
                <span>View All</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            {data.ongoingProjects.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
                  <FolderKanban size={26} />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#202B2F]">
                  No ongoing projects yet
                </h3>
                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#536166]">
                  You have not been assigned to any research projects yet.
                  Submit a research proposal to start collaborating with mentors.
                </p>
                <Link
                  href="/student/submit-research"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
                >
                  <FilePlus2 size={16} />
                  <span>Submit Research</span>
                </Link>
              </div>
            ) : (
              <ul className="mt-4 space-y-3.5">
                {data.ongoingProjects.map((project) => (
                  <li
                    key={project.id}
                    className="rounded-xl border border-[#E6ECEA] bg-[#F8F6F0]/60 p-4 transition hover:border-[#087F83]/50 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-bold text-[#202B2F]">
                          {project.title}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-xs font-semibold text-[#087F83]">
                            <Layers size={12} />
                            {project.domain}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                              project.status
                            )}`}
                          >
                            {project.status}
                          </span>
                        </div>
                      </div>

                      {project.completionPercentage !== null && (
                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#087F83] ring-1 ring-[#DCE5E2]">
                          {project.completionPercentage}% complete
                        </span>
                      )}
                    </div>

                    {project.completionPercentage !== null && (
                      <div className="mt-3">
                        <progress
                          aria-label={`${project.title} completion`}
                          value={project.completionPercentage}
                          max={100}
                          className="sead-progress"
                        />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECEA] pt-2.5 text-xs text-[#536166]">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck size={14} className="text-[#087F83]" />
                        <span>
                          Mentor:{" "}
                          <strong className="font-semibold text-[#202B2F]">
                            {project.mentorName ?? "Pending assignment"}
                          </strong>
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} className="text-[#536166]" />
                        <span>Updated {formatDate(project.updatedAt)}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* D. Project Progress (5 columns on desktop) */}
          <section
            aria-labelledby="project-progress-heading"
            className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div className="border-b border-[#EDF2F0] pb-4">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="project-progress-heading"
                  className="text-lg font-bold text-[#202B2F]"
                >
                  Project Progress
                </h2>
                {data.progress.overallProgress !== null && (
                  <span className="rounded-full bg-[#E4EFEC] px-3 py-1 text-xs font-extrabold text-[#087F83]">
                    {data.progress.overallProgress}%
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#536166]">
                {data.progress.projectTitle
                  ? `Milestones for ${data.progress.projectTitle}`
                  : "Overall progress across your research stages"}
              </p>
            </div>

            {/* Overall Progress Bar or Unavailable State */}
            {data.progress.hasData && data.progress.overallProgress !== null ? (
              <div className="mt-4 rounded-xl bg-[#F8F6F0] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#202B2F]">
                  <span>Overall Project Progress</span>
                  <span className="text-[#087F83]">
                    {data.progress.overallProgress}%
                  </span>
                </div>
                <progress
                  aria-label="Overall project progress"
                  value={data.progress.overallProgress}
                  max={100}
                  className="sead-progress mt-2.5"
                />
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-[#C7D6D2] bg-[#F8F6F0]/70 p-4 text-center">
                <TrendingUp
                  size={22}
                  className="mx-auto text-[#087F83]"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-bold text-[#202B2F]">
                  Progress data unavailable
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#536166]">
                  Milestone completion percentages will appear once your project
                  progress reports are recorded.
                </p>
              </div>
            )}

            {/* 4 Standard Milestones */}
            <div className="mt-5 flex-1">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#536166]">
                Project Milestones
              </p>
              <ul className="space-y-3">
                {milestoneRows.map((milestone, index) => {
                  const isComplete = milestone.progress === 100;
                  return (
                    <li
                      key={milestone.key}
                      className="rounded-xl border border-[#EDF2F0] bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isComplete
                                ? "bg-[#087F83] text-white"
                                : "bg-[#E4EFEC] text-[#087F83]"
                            }`}
                          >
                            {isComplete ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              index + 1
                            )}
                          </span>
                          <span className="text-sm font-semibold text-[#202B2F]">
                            {milestone.label}
                          </span>
                        </div>

                        <span className="text-xs font-semibold text-[#536166]">
                          {milestone.progress !== null
                            ? `${milestone.progress}%`
                            : milestone.status ?? "Not started"}
                        </span>
                      </div>

                      {milestone.progress !== null && (
                        <progress
                          aria-label={`${milestone.label} progress`}
                          value={milestone.progress}
                          max={100}
                          className="sead-progress mt-2.5"
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>

        {/* F. Recent Activity & G. Upcoming Tasks */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* F. Recent Activity */}
          <section
            aria-labelledby="recent-activity-heading"
            className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm"
          >
            <div className="border-b border-[#EDF2F0] pb-4">
              <h2
                id="recent-activity-heading"
                className="text-lg font-bold text-[#202B2F]"
              >
                Recent Activity
              </h2>
              <p className="mt-0.5 text-xs text-[#536166]">
                Submissions, mentor updates, and collaboration events
              </p>
            </div>

            {data.recentActivities.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F6F0] text-[#536166]">
                  <Clock size={22} />
                </div>
                <h3 className="mt-3.5 text-base font-bold text-[#202B2F]">
                  No recent activity
                </h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#536166]">
                  Activity from your research submissions, mentor assignments,
                  feedback, and team discussions will appear here.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#EDF2F0]">
                {data.recentActivities.map((activity) => {
                  const visual = getActivityVisual(activity.type);
                  const Icon = visual.icon;
                  return (
                    <li
                      key={activity.id}
                      className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${visual.badgeClass}`}
                      >
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-bold text-[#202B2F]">
                            {activity.title}
                          </p>
                          <span className="text-[11px] font-medium text-[#536166]">
                            {formatRelativeOrDate(activity.timestamp)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#536166]">
                          {activity.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* G. Upcoming Tasks */}
          <section
            aria-labelledby="upcoming-tasks-heading"
            className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F0] pb-4">
              <div>
                <h2
                  id="upcoming-tasks-heading"
                  className="text-lg font-bold text-[#202B2F]"
                >
                  Upcoming Tasks
                </h2>
                <p className="mt-0.5 text-xs text-[#536166]">
                  Pending deliverables, reviews, and scheduled milestones
                </p>
              </div>
              <Link
                href="/student/progress"
                className="text-xs font-bold text-[#087F83] transition hover:text-[#06676A]"
              >
                Track Progress
              </Link>
            </div>

            {data.upcomingTasks.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
                  <CalendarClock size={22} />
                </div>
                <h3 className="mt-3.5 text-base font-bold text-[#202B2F]">
                  No upcoming tasks
                </h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#536166]">
                  You have no pending tasks right now. Scheduled reviews, team
                  meetings, and report deadlines will appear here.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.upcomingTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#202B2F]">
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#536166]">
                        <span className="rounded-md bg-white px-2 py-0.5 font-medium text-[#202B2F] ring-1 ring-[#DCE5E2]">
                          {task.category}
                        </span>
                        {task.projectTitle && (
                          <span className="truncate">{task.projectTitle}</span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                          task.status
                        )}`}
                      >
                        {task.status}
                      </span>
                      <p className="mt-1 text-[11px] font-medium text-[#536166]">
                        {task.dueDate
                          ? `Due ${formatDate(task.dueDate)}`
                          : "No due date"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
