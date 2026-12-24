"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  Hourglass,
  RefreshCw,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import {
  MonthlySubmissionTrendChart,
  ProjectProgressChart,
  PublicationStatusChart,
  ResearchContributionChart,
} from "@/components/researcher/ResearcherDashboardCharts";
import { formatShortDate, getResearcherStatusBadgeClass } from "@/lib/researcher-ui-utils";
import type { ResearcherDashboardData } from "@/lib/researcher-types";

export default function ResearcherDashboardClient({
  initialData,
}: {
  initialData: ResearcherDashboardData;
}) {
  const [data, setData] = useState(initialData);
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/researcher/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setData(json.data as ResearcherDashboardData);
      }
    } finally {
      setRefreshing(false);
    }
  }

  const statCards = [
    { label: "Total Research Projects", value: data.stats.totalProjects, href: "/researcher/projects", icon: FolderKanban, bg: "bg-[#E4EFEC] text-[#087F83]" },
    { label: "Active Projects", value: data.stats.activeProjects, href: "/researcher/projects?status=Active", icon: Sparkles, bg: "bg-blue-50 text-blue-600" },
    { label: "Completed Projects", value: data.stats.completedProjects, href: "/researcher/projects?status=Completed", icon: CheckCircle2, bg: "bg-emerald-50 text-emerald-600" },
    { label: "Papers Submitted", value: data.stats.papersSubmitted, href: "/researcher/papers", icon: Send, bg: "bg-purple-50 text-purple-600" },
    { label: "Published Papers", value: data.stats.publishedPapers, href: "/researcher/publications", icon: Award, bg: "bg-[#FDF3DC] text-[#B87D14]" },
    { label: "Pending Reviews", value: data.stats.pendingReviews, href: "/researcher/submissions", icon: Hourglass, bg: "bg-amber-50 text-amber-700" },
    { label: "Research Collaborations", value: data.stats.collaborations, href: "/researcher/collaborations", icon: Users, bg: "bg-[#E4EFEC] text-[#087F83]" },
  ];

  return (
    <>
      <ResearcherTopHeader
        title="Researcher Dashboard"
        subtitle="Track projects, manuscripts, collaborations, publications, and review updates."
        unreadCount={data.unreadNotificationsCount}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Welcome Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-[#087F83] px-6 py-7 text-white shadow-md sm:px-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
          <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-[#06676A] px-3 py-1 text-xs font-semibold text-[#E4EFEC]">
                <Sparkles size={13} className="text-[#E5A52E]" />
                SEAD Researcher Workspace
              </p>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Welcome back, {data.researcher.fullName}
              </h2>
              <p className="mt-2 text-sm text-[#E4EFEC]">
                {data.researcher.institution
                  ? `Driving research initiatives from ${data.researcher.institution}.`
                  : "Manage your projects, manuscripts, datasets, and collaborations in one place."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/researcher/projects"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-5 py-3 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645]"
              >
                <FolderKanban size={17} />
                My Research Projects
              </Link>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-60"
              >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                Sync Data
              </button>
            </div>
          </div>
        </section>

        {/* 7 Summary KPI Cards */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="group rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#087F83] hover:shadow-md"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.bg}`}>
                  <Icon size={19} />
                </div>
                <p className="mt-3 text-2xl font-extrabold tabular-nums text-[#202B2F]">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-bold leading-snug text-[#536166] group-hover:text-[#087F83]">
                  {card.label}
                </p>
              </Link>
            );
          })}
        </section>

        {/* 4 Interactive Charts */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Research Project Progress</h2>
              <Link href="/researcher/projects" className="text-xs font-bold text-[#087F83]">View All</Link>
            </div>
            <ProjectProgressChart data={data.projectProgressChart} />
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Monthly Paper Submission Trend</h2>
              <Link href="/researcher/papers" className="text-xs font-bold text-[#087F83]">Papers</Link>
            </div>
            <MonthlySubmissionTrendChart data={data.monthlySubmissionTrend} />
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Publication Status Distribution</h2>
            </div>
            <PublicationStatusChart data={data.publicationStatusDistribution} />
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Research Contribution Chart</h2>
            </div>
            <ResearchContributionChart data={data.contributionChart} />
          </article>
        </section>

        {/* Active Projects & Recent Publications */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Active Research Projects</h2>
              <Link href="/researcher/projects" className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83]">
                View All <ArrowRight size={13} />
              </Link>
            </div>
            {data.activeProjects.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#536166]">
                No active research projects yet. Visit My Research Projects to start one.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.activeProjects.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/researcher/projects/${p.id}`}
                      className="block rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-3.5 transition hover:border-[#087F83] hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#202B2F]">{p.title}</p>
                        <span className="text-xs font-extrabold text-[#087F83]">{p.progress}%</span>
                      </div>
                      <p className="mt-1 text-xs text-[#536166]">{p.domain}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h2 className="text-base font-bold text-[#202B2F]">Recent Publications</h2>
              <Link href="/researcher/publications" className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83]">
                View All <ArrowRight size={13} />
              </Link>
            </div>
            {data.recentPublications.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#536166]">
                No verified publications yet. Approved and published papers appear here.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.recentPublications.map((pub) => (
                  <li key={pub.id} className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-3.5">
                    <p className="text-sm font-bold text-[#202B2F]">{pub.title}</p>
                    <p className="mt-0.5 text-xs text-[#536166]">
                      {pub.journal} · {formatShortDate(pub.publicationDate)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        {/* Activities, Deadlines & Notifications */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 border-b border-[#EDF2F0] pb-3">
              <Clock size={16} className="text-[#087F83]" />
              <h2 className="text-sm font-bold text-[#202B2F]">Recent Research Activities</h2>
            </div>
            {data.recentActivities.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#536166]">No activities yet.</p>
            ) : (
              <ul className="space-y-3">
                {data.recentActivities.map((act) => (
                  <li key={act.id} className="text-xs">
                    <p className="font-bold text-[#202B2F]">{act.title}</p>
                    <p className="truncate text-[#536166]">{act.description}</p>
                    <p className="text-[11px] text-[#7A8A90]">{formatShortDate(act.timestamp)}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 border-b border-[#EDF2F0] pb-3">
              <CalendarClock size={16} className="text-[#E5A52E]" />
              <h2 className="text-sm font-bold text-[#202B2F]">Upcoming Deadlines</h2>
            </div>
            {data.upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#536166]">No upcoming deadlines scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {data.upcomingDeadlines.map((dl) => (
                  <li key={dl.id} className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#202B2F]">{dl.title}</p>
                      <p className="text-[#536166]">{dl.kind}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getResearcherStatusBadgeClass(dl.status)}`}>
                      {formatShortDate(dl.dueDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <span className="flex items-center gap-2">
                <Bell size={16} className="text-[#087F83]" />
                <h2 className="text-sm font-bold text-[#202B2F]">Recent Notifications</h2>
              </span>
              <Link href="/researcher/notifications" className="text-xs font-bold text-[#087F83]">View All</Link>
            </div>
            {data.recentNotifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#536166]">No notifications yet.</p>
            ) : (
              <ul className="space-y-3">
                {data.recentNotifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="text-xs">
                    <p className="flex items-center gap-1.5 font-bold text-[#202B2F]">
                      {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-[#087F83]" />}
                      <span className="truncate">{n.title}</span>
                    </p>
                    <p className="truncate text-[#536166]">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>

        <div className="flex items-center justify-end text-xs text-[#7A8A90]">
          <FileText size={13} className="mr-1.5" />
          Live MongoDB Atlas records · Last synced {new Date(data.syncedAt).toLocaleTimeString()}
        </div>
      </main>
    </>
  );
}
