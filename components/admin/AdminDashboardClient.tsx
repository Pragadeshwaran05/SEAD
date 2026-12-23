"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Users,
} from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import AddUserModal from "@/components/admin/AddUserModal";
import DashboardWelcomeBanner from "@/components/admin/dashboard/DashboardWelcomeBanner";
import KpiStatCard from "@/components/admin/dashboard/KpiStatCard";
import ChartCard from "@/components/admin/dashboard/ChartCard";
import {
  InstitutionActivityBarChart,
  PaperSubmissionTrendsLineChart,
  ProjectStatusDoughnutChart,
  ResearchDomainPieChart,
  SubmissionApprovalBarChart,
  UserDistributionChart,
} from "@/components/admin/dashboard/AdminAnalyticsCharts";
import type { AdminDashboardData, TrendRange } from "@/lib/admin-types";

function formatRelativeOrDate(iso: string | null): string {
  if (!iso) return "Recently";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently";
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins >= 0 && diffMins < 60) {
    return diffMins <= 1 ? "Just now" : `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours >= 0 && diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminDashboardClient({
  initialData,
}: {
  initialData: AdminDashboardData;
}) {
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [syncing, setSyncing] = useState(false);
  const [chartLoading, setChartLoading] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function refreshDashboard(
    range: TrendRange = data.submissionTrend.range,
    year: number = data.submissionTrend.year,
    mode: "sync" | "chart" = "sync"
  ) {
    if (mode === "sync") {
      if (syncing) return;
      setSyncing(true);
      setFeedback(null);
    } else {
      setChartLoading(true);
    }

    try {
      const response = await fetch(
        `/api/admin/dashboard?range=${encodeURIComponent(range)}&year=${year}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.data) {
        setFeedback({
          type: "error",
          message:
            payload.message || "Failed to synchronize data from MongoDB.",
        });
        return;
      }

      setData(payload.data as AdminDashboardData);
      if (mode === "sync") {
        setFeedback({
          type: "success",
          message: `Platform data synchronized from MongoDB at ${new Date(
            payload.data.syncedAt
          ).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })}.`,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Network error: unable to reach database API.",
      });
    } finally {
      setSyncing(false);
      setChartLoading(false);
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Admin Dashboard"
        subtitle="Monitor users, research analytics, submission trends, and approvals across SEAD."
        notifications={data.notifications}
        unreadCount={data.unreadNotificationsCount}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        {/* Sync / Action Feedback Banner */}
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === "success" ? (
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle size={18} className="shrink-0 text-red-600" />
              )}
              <span className="font-medium">{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold underline underline-offset-2 opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Welcome Banner */}
        <DashboardWelcomeBanner
          syncing={syncing}
          onAddUser={() => setAddUserOpen(true)}
          onSync={() =>
            refreshDashboard(
              data.submissionTrend.range,
              data.submissionTrend.year,
              "sync"
            )
          }
        />

        {/* 5 KPI Statistic Cards */}
        <section aria-label="Platform key performance indicators">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <KpiStatCard
              label="Total Users"
              stat={data.stats.totalUsers}
              href="/admin/users"
              icon={Users}
              iconBgClass="bg-[#E4EFEC] text-[#087F83]"
              hoverBorderClass="hover:border-[#087F83]"
              helperText={
                data.stats.mentorsCount > 0 || data.stats.adminsCount > 0
                  ? `${data.stats.mentorsCount} mentors · ${data.stats.adminsCount} admins`
                  : "All registered accounts"
              }
            />
            <KpiStatCard
              label="Students"
              stat={data.stats.students}
              href="/admin/students"
              icon={GraduationCap}
              iconBgClass="bg-blue-50 text-blue-600"
              hoverBorderClass="hover:border-blue-400"
              helperText="Registered student accounts"
            />
            <KpiStatCard
              label="Faculty"
              stat={data.stats.faculty}
              href="/admin/faculty"
              icon={BookOpenCheck}
              iconBgClass="bg-purple-50 text-purple-600"
              hoverBorderClass="hover:border-purple-400"
              helperText="Registered faculty members"
            />
            <KpiStatCard
              label="Researchers"
              stat={data.stats.researchers}
              href="/admin/researchers"
              icon={FlaskConical}
              iconBgClass="bg-[#FDF3DC] text-[#B87D14]"
              hoverBorderClass="hover:border-[#E5A52E]"
              helperText="Active researcher accounts"
            />
            <KpiStatCard
              label="Institutions"
              stat={data.stats.institutions}
              href="/admin/institutions"
              icon={Building2}
              iconBgClass="bg-emerald-50 text-emerald-600"
              hoverBorderClass="hover:border-emerald-400"
              helperText="Unique colleges & partners"
            />
          </div>
        </section>

        {/* Analytics Section – Row 1: Chart 1 & Chart 2 (Doughnuts) */}
        <section
          aria-label="User and project distribution analytics"
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <ChartCard
            title="User Distribution"
            subtitle="Role-wise breakdown across SEAD platform accounts"
            href="/admin/users"
            linkLabel="Manage Users"
          >
            <UserDistributionChart
              total={data.userDistribution.total}
              items={data.userDistribution.items}
            />
          </ChartCard>

          <ChartCard
            title="Research Project Status"
            subtitle="Active, pending approval, completed, and rejected projects"
            href="/admin/projects"
            linkLabel="Manage Projects"
          >
            <ProjectStatusDoughnutChart
              total={data.projectStatusChart.total}
              items={data.projectStatusChart.items}
            />
          </ChartCard>
        </section>

        {/* Analytics Section – Row 2: Chart 3 (Line) & Chart 4 (Bar) */}
        <section
          aria-label="Paper submission trends and approval status"
          className="grid grid-cols-1 gap-5 xl:grid-cols-12"
        >
          <ChartCard
            title="Paper Submission Trends"
            subtitle="Monthly submissions and publications over time"
            href="/admin/papers"
            linkLabel="View Papers"
            className="xl:col-span-7"
          >
            <PaperSubmissionTrendsLineChart
              range={data.submissionTrend.range}
              year={data.submissionTrend.year}
              availableYears={data.submissionTrend.availableYears}
              totalSubmissions={data.submissionTrend.totalSubmissions}
              totalPublications={data.submissionTrend.totalPublications}
              points={data.submissionTrend.points}
              loading={chartLoading}
              onRangeChange={(nextRange, nextYear) =>
                refreshDashboard(nextRange, nextYear, "chart")
              }
            />
          </ChartCard>

          <ChartCard
            title="Submission Approval Status"
            subtitle="Papers and proposals grouped by review decision stage"
            href="/admin/submissions"
            linkLabel="Review Queue"
            className="xl:col-span-5"
          >
            <SubmissionApprovalBarChart
              total={data.approvalStatusChart.total}
              items={data.approvalStatusChart.items}
            />
          </ChartCard>
        </section>

        {/* Analytics Section – Row 3: Chart 5 (Horizontal Bar) & Chart 6 (Pie) */}
        <section
          aria-label="Institution activity and research domain distribution"
          className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        >
          <ChartCard
            title="Institution-wise Research Activity"
            subtitle="Research project and submission counts across institutions"
            href="/admin/institutions"
            linkLabel="View Institutions"
          >
            <InstitutionActivityBarChart
              totalProjects={data.institutionActivity.totalProjects}
              totalSubmissions={data.institutionActivity.totalSubmissions}
              items={data.institutionActivity.items}
            />
          </ChartCard>

          <ChartCard
            title="Research Domain Distribution"
            subtitle="Breakdown across primary research disciplines"
            href="/admin/reports"
            linkLabel="Full Report"
          >
            <ResearchDomainPieChart
              total={data.domainDistribution.total}
              items={data.domainDistribution.items}
            />
          </ChartCard>
        </section>

        {/* Compact Actionable Footer: Recent Activities & Pending Approvals */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <article className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#EDF2F0] pb-3.5">
              <div>
                <h2 className="text-base font-bold text-[#202B2F]">
                  Recent Platform Activities
                </h2>
                <p className="mt-0.5 text-xs text-[#536166]">
                  Latest registrations, submissions, and review events
                </p>
              </div>
              <Link
                href="/admin/reports#activities"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:text-[#06676A]"
              >
                View All <ArrowRight size={13} />
              </Link>
            </div>

            {data.recentActivities.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <Clock size={22} className="text-[#536166]" />
                <p className="mt-2 text-sm font-semibold text-[#202B2F]">
                  No recent activities
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EDF2F0]">
                {data.recentActivities.map((act) => (
                  <li
                    key={act.id}
                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#202B2F]">
                        {act.title}
                      </p>
                      <p className="truncate text-xs text-[#536166]">
                        {act.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-[#536166]">
                      {formatRelativeOrDate(act.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#EDF2F0] pb-3.5">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#202B2F]">
                  Pending Approvals
                </h2>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FDF3DC] px-1.5 text-[11px] font-extrabold text-[#9A6810]">
                  {data.pendingApprovalsCount}
                </span>
              </div>
              <Link
                href="/admin/submissions?status=pending"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:text-[#06676A]"
              >
                Review Queue <ArrowRight size={13} />
              </Link>
            </div>

            {data.pendingApprovals.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <ClipboardCheck size={22} className="text-[#087F83]" />
                <p className="mt-2 text-sm font-semibold text-[#202B2F]">
                  No pending approvals
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {data.pendingApprovals.map((item) => {
                  const Icon =
                    item.source === "project" ? FolderKanban : FileText;
                  return (
                    <li key={`${item.source}-${item.id}`}>
                      <Link
                        href={item.href}
                        className="group flex items-center gap-3 rounded-xl border border-[#E6ECEA] bg-[#F8F6F0]/60 p-3 transition hover:border-[#087F83] hover:bg-white"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#087F83] ring-1 ring-[#DCE5E2]">
                          <Icon size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#202B2F] group-hover:text-[#087F83]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[#536166]">
                            {item.sourceLabel} ·{" "}
                            {formatRelativeOrDate(item.submittedAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#E5A52E]/50 bg-[#FDF3DC] px-2 py-0.5 text-[10px] font-bold uppercase text-[#9A6810]">
                          {item.status.replace(/_/g, " ")}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        </section>
      </main>

      <AddUserModal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        onCreated={() => {
          setFeedback({
            type: "success",
            message: "New user added successfully. Dashboard refreshed.",
          });
          refreshDashboard(
            data.submissionTrend.range,
            data.submissionTrend.year,
            "chart"
          );
        }}
      />
    </>
  );
}
