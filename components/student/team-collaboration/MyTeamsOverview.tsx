"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Upload,
  User,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import type {
  SelectedTeamWorkspace,
  TeamCollabSection,
  TeamSummary,
} from "@/lib/team-types";
import {
  formatActivityTime,
  formatTeamDate,
  getActivityVisual,
  getTeamStatusBadgeClass,
} from "@/components/student/team-collaboration/team-ui-utils";

interface MyTeamsOverviewProps {
  teams: TeamSummary[];
  workspace: SelectedTeamWorkspace | null;
  selectedTeamId: string | null;
  loadingWorkspace: boolean;
  onSelectTeam: (teamId: string) => void;
  onNavigateSection: (section: TeamCollabSection) => void;
  onOpenCreateTeam: () => void;
  onOpenJoinTeam: () => void;
  onOpenTeamSettings: () => void;
  onOpenProjectDetails: () => void;
  onOpenQuickAction: (
    action: "task" | "document" | "meeting" | "announcement"
  ) => void;
}

export default function MyTeamsOverview({
  teams,
  workspace,
  selectedTeamId,
  loadingWorkspace,
  onSelectTeam,
  onNavigateSection,
  onOpenCreateTeam,
  onOpenJoinTeam,
  onOpenTeamSettings,
  onOpenProjectDetails,
  onOpenQuickAction,
}: MyTeamsOverviewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [cutoffMs] = useState(() => Date.now() - 3600 * 1000);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.projectTitle.toLowerCase().includes(q) ||
        t.researchDomain.toLowerCase().includes(q)
    );
  }, [teams, searchQuery]);

  const upcomingMeetings = useMemo(() => {
    if (!workspace) return [];
    return workspace.meetings.filter((m) => {
      if (m.status !== "Scheduled") return false;
      const dt = new Date(`${m.date}T${m.endTime || m.startTime || "23:59"}`);
      return Number.isNaN(dt.getTime()) || dt.getTime() >= cutoffMs;
    });
  }, [workspace, cutoffMs]);

  const nextMeeting = upcomingMeetings[0] ?? null;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[305px_minmax(0,1fr)]">
      {/* LEFT COLUMN: My Teams list */}
      <section
        aria-label="My Teams list"
        className="rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#202B2F]">
            My Teams ({teams.length})
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenJoinTeam}
              className="inline-flex items-center gap-1 rounded-lg border border-[#087F83] bg-white px-2.5 py-1.5 text-xs font-bold text-[#087F83] transition hover:bg-[#E4EFEC]"
            >
              <UserPlus size={13} />
              <span>Join Team</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateTeam}
              className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#06676A]"
            >
              <Plus size={14} />
              <span>Create Team</span>
            </button>
          </div>
        </div>

        {/* Team Search */}
        <div className="relative mt-3.5">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#536166]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team or project..."
            aria-label="Search team or project"
            className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] py-2 pl-9 pr-3 text-xs text-[#202B2F] outline-none transition placeholder:text-[#7D8C90] focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
          />
        </div>

        {/* Team Cards */}
        {teams.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#C9D6D2] bg-[#F8F6F0]/70 p-6 text-center">
            <Users
              size={24}
              className="mx-auto text-[#087F83]"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-bold text-[#202B2F]">
              No teams yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#536166]">
              Create a research team linked to your project or join an existing
              team using a Team ID or invitation code.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenCreateTeam}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#06676A]"
              >
                <Plus size={14} />
                <span>Create Team</span>
              </button>
              <button
                type="button"
                onClick={onOpenJoinTeam}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#087F83] bg-white px-3.5 py-2 text-xs font-bold text-[#087F83] transition hover:bg-[#E4EFEC]"
              >
                <UserPlus size={14} />
                <span>Join Team</span>
              </button>
            </div>
          </div>
        ) : filteredTeams.length === 0 ? (
          <p className="mt-6 text-center text-xs text-[#536166]">
            No teams match &ldquo;{searchQuery}&rdquo;.
          </p>
        ) : (
          <ul className="mt-3.5 space-y-2.5">
            {filteredTeams.map((team) => {
              const isSelected = team.id === selectedTeamId;
              return (
                <li key={team.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectTeam(team.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectTeam(team.id);
                      }
                    }}
                    aria-pressed={isSelected}
                    className={`w-full cursor-pointer rounded-xl p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-[#087F83] ${
                      isSelected
                        ? "border-2 border-[#087F83] bg-[#E4EFEC]/65 shadow-xs"
                        : "border border-[#DCE5E2] bg-white hover:border-[#087F83]/50 hover:bg-[#F8F6F0]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isSelected
                              ? "bg-[#D2EAE6] text-[#087F83]"
                              : "bg-[#EEF2F6] text-[#087F83]"
                          }`}
                        >
                          <Users size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#202B2F]">
                            {team.name}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-[#536166]">
                            {team.projectTitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${getTeamStatusBadgeClass(
                          team.status
                        )}`}
                      >
                        {team.status}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECEA]/80 pt-2.5 text-[11px] font-medium text-[#536166]">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} />
                          <span>
                            {team.memberCount}{" "}
                            {team.memberCount === 1 ? "Member" : "Members"}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          <span>Since {formatTeamDate(team.startDate)}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTeam(team.id);
                        }}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                          isSelected
                            ? "bg-[#087F83] text-white"
                            : "border border-[#087F83]/35 bg-[#F8F6F0] text-[#087F83] hover:bg-[#E4EFEC]"
                        }`}
                      >
                        View Team
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* RIGHT WORKSPACE: Selected Team Overview + Bottom 3 Cards */}
      {loadingWorkspace ? (
        <div className="space-y-5">
          <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
          </div>
        </div>
      ) : !workspace ? (
        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
            <Users size={28} />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#202B2F]">
            Welcome to SEAD Team Collaboration
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#536166]">
            Create your first research team or join an existing team to
            coordinate tasks, share documents, schedule meetings, and collaborate
            with teammates.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCreateTeam}
              className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
            >
              <Plus size={16} />
              <span>Create Your First Team</span>
            </button>
            <button
              type="button"
              onClick={onOpenJoinTeam}
              className="inline-flex items-center gap-2 rounded-xl border border-[#087F83] bg-white px-5 py-2.5 text-sm font-bold text-[#087F83] transition hover:bg-[#E4EFEC]"
            >
              <UserPlus size={16} />
              <span>Join Team</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-5">
          {/* CENTRE OVERVIEW CARD: Selected Team Overview + Metadata + 4 Stats */}
          <section
            aria-label="Selected team overview"
            className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:p-6"
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
                  <Users size={24} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="truncate text-xl font-extrabold text-[#202B2F]">
                      {workspace.team.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getTeamStatusBadgeClass(
                        workspace.team.status
                      )}`}
                    >
                      {workspace.team.status}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#536166] sm:text-sm">
                    <span className="truncate">{workspace.team.projectTitle}</span>
                    {workspace.team.teamCode && (
                      <span className="inline-flex shrink-0 items-center rounded-md bg-[#F8F6F0] px-2 py-0.5 font-mono text-[11px] font-bold text-[#087F83] ring-1 ring-[#DCE5E2]">
                        ID: {workspace.team.teamCode}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTeamSettings}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#F8F6F0]"
                >
                  <Settings size={15} className="text-[#536166]" />
                  <span>Team Settings</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenProjectDetails}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#F8F6F0]"
                >
                  <ExternalLink size={15} className="text-[#087F83]" />
                  <span>Project Details</span>
                </button>
              </div>
            </div>

            {/* 4-Column Team Metadata Strip */}
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/75 px-4 py-3.5 md:grid-cols-4">
              <div className="flex items-center gap-2.5">
                <User size={17} className="shrink-0 text-[#536166]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#536166]">
                    Team Leader
                  </dt>
                  <dd className="truncate text-xs font-extrabold text-[#202B2F]">
                    {workspace.team.leaderName}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Users size={17} className="shrink-0 text-[#536166]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#536166]">
                    Members
                  </dt>
                  <dd className="text-xs font-extrabold text-[#202B2F]">
                    {workspace.team.memberCount}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Layers size={17} className="shrink-0 text-[#536166]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#536166]">
                    Research Domain
                  </dt>
                  <dd className="truncate text-xs font-extrabold text-[#202B2F]">
                    {workspace.team.researchDomain}
                  </dd>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Calendar size={17} className="shrink-0 text-[#536166]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#536166]">
                    Started On
                  </dt>
                  <dd className="truncate text-xs font-extrabold text-[#202B2F]">
                    {formatTeamDate(workspace.team.startDate)}
                  </dd>
                </div>
              </div>
            </dl>

            {/* 4 Statistics Cards */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#CBE7E5] bg-[#EAF6F5] px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#087F83]">
                  <ClipboardList size={20} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#536166]">Tasks</p>
                  <p className="text-2xl font-extrabold text-[#202B2F]">
                    {workspace.stats.totalTasks}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#CCE0F5] bg-[#EDF5FD] px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-blue-600">
                  <RefreshCw size={20} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#536166]">
                    In Progress
                  </p>
                  <p className="text-2xl font-extrabold text-[#202B2F]">
                    {workspace.stats.inProgress}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#CBE6D0] bg-[#ECF8EE] px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-emerald-600">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#536166]">
                    Completed
                  </p>
                  <p className="text-2xl font-extrabold text-[#202B2F]">
                    {workspace.stats.completed}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#F5CECE] bg-[#FDF0F0] px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-red-600">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#536166]">
                    Overdue
                  </p>
                  <p className="text-2xl font-extrabold text-[#202B2F]">
                    {workspace.stats.overdue}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* BOTTOM ROW: Recent Team Activity + Upcoming Meetings + Quick Actions */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_225px]">
            {/* D. Recent Team Activity */}
            <section
              aria-labelledby="recent-team-activity-heading"
              className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3
                  id="recent-team-activity-heading"
                  className="text-base font-extrabold text-[#202B2F]"
                >
                  Recent Team Activity
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateSection("team-activity")}
                  className="text-xs font-bold text-[#087F83] hover:underline"
                >
                  View All
                </button>
              </div>

              {workspace.activities.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                  <Clock size={22} className="text-[#8FA5AA]" />
                  <p className="mt-2 text-xs font-semibold text-[#202B2F]">
                    No recent team activity
                  </p>
                  <p className="mt-1 text-[11px] text-[#536166]">
                    Task updates, uploads, and meetings will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#EDF2F0]">
                  {workspace.activities.slice(0, 4).map((act) => {
                    const visual = getActivityVisual(act.type);
                    const Icon = visual.icon;
                    return (
                      <li
                        key={act.id}
                        className="flex items-start gap-3 py-3 first:pt-1 last:pb-0"
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${visual.bgClass}`}
                        >
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-xs font-bold text-[#202B2F]">
                              {act.title}
                            </p>
                            <span className="shrink-0 text-[11px] text-[#536166]">
                              {formatActivityTime(act.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#536166]">
                            {act.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* E. Upcoming Meetings */}
            <section
              aria-labelledby="upcoming-meetings-heading"
              className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <h3
                  id="upcoming-meetings-heading"
                  className="text-base font-extrabold text-[#202B2F]"
                >
                  Upcoming Meetings
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateSection("meetings-calendar")}
                  className="text-xs font-bold text-[#087F83] hover:underline"
                >
                  View Calendar
                </button>
              </div>

              {!nextMeeting ? (
                <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                  <Calendar size={22} className="text-[#8FA5AA]" />
                  <p className="mt-2 text-xs font-semibold text-[#202B2F]">
                    No upcoming meetings
                  </p>
                  <p className="mt-1 text-[11px] text-[#536166]">
                    Use Schedule Meeting to coordinate with your team.
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/65 p-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E4EFEC] text-[#087F83]">
                        <Calendar size={16} />
                      </div>
                      <h4 className="text-sm font-extrabold text-[#202B2F]">
                        {nextMeeting.title}
                      </h4>
                    </div>

                    <div className="space-y-1.5 pl-1 text-xs text-[#536166]">
                      <p className="flex items-center gap-2">
                        <Calendar size={13} className="shrink-0" />
                        <span>
                          {formatTeamDate(nextMeeting.date)},{" "}
                          {nextMeeting.startTime} – {nextMeeting.endTime}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        {nextMeeting.mode === "Online" ? (
                          <Video size={13} className="shrink-0" />
                        ) : (
                          <MapPin size={13} className="shrink-0" />
                        )}
                        <span className="truncate">
                          {nextMeeting.mode}
                          {nextMeeting.location
                            ? ` (${nextMeeting.location})`
                            : ""}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users size={13} className="shrink-0" />
                        <span className="truncate">
                          {nextMeeting.participants.join(", ") ||
                            "All Team Members"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {nextMeeting.mode === "Online" && nextMeeting.meetingLink && (
                    <a
                      href={nextMeeting.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F83] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#06676A]"
                    >
                      <Video size={15} />
                      <span>Join Meeting</span>
                    </a>
                  )}
                </div>
              )}
            </section>

            {/* F. Quick Actions */}
            <section
              aria-labelledby="quick-actions-heading"
              className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm md:col-span-2 xl:col-span-1"
            >
              <h3
                id="quick-actions-heading"
                className="flex items-center gap-1.5 pb-3 text-base font-extrabold text-[#202B2F]"
              >
                <span className="text-[#087F83]" aria-hidden="true">
                  ⚡
                </span>
                <span>Quick Actions</span>
              </h3>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
                <button
                  type="button"
                  onClick={() => onOpenQuickAction("task")}
                  className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC]/50"
                >
                  <Plus size={15} className="text-[#087F83]" />
                  <span>Create Task</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuickAction("document")}
                  className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC]/50"
                >
                  <Upload size={15} className="text-[#087F83]" />
                  <span>Upload Document</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuickAction("meeting")}
                  className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC]/50"
                >
                  <Calendar size={15} className="text-[#087F83]" />
                  <span>Schedule Meeting</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuickAction("announcement")}
                  className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 text-xs font-bold text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC]/50"
                >
                  <Megaphone size={15} className="text-[#087F83]" />
                  <span>Post Announcement</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
