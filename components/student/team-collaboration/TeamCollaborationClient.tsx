"use client";

import { useCallback, useState } from "react";
import {
  Activity,
  Calendar,
  CheckSquare,
  Folder,
  LayoutGrid,
  MessageCircle,
  Plus,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import { useStudentUser } from "@/components/student/StudentUserContext";
import MyTeamsOverview from "@/components/student/team-collaboration/MyTeamsOverview";
import TeamMembersTab from "@/components/student/team-collaboration/TeamMembersTab";
import TeamChatTab from "@/components/student/team-collaboration/TeamChatTab";
import AssignedTasksTab from "@/components/student/team-collaboration/AssignedTasksTab";
import SharedDocumentsTab from "@/components/student/team-collaboration/SharedDocumentsTab";
import TeamActivityTab from "@/components/student/team-collaboration/TeamActivityTab";
import MeetingsCalendarTab from "@/components/student/team-collaboration/MeetingsCalendarTab";
import TaskManagementTab from "@/components/student/team-collaboration/TaskManagementTab";
import {
  CreateTeamModal,
  JoinTeamModal,
  ProjectDetailsModal,
  QuickActionModals,
  TeamSettingsModal,
} from "@/components/student/team-collaboration/TeamModals";
import type {
  SelectedTeamWorkspace,
  TeamCollabSection,
  TeamCollaborationInitialData,
  TeamSummary,
} from "@/lib/team-types";
import type { NotificationItem } from "@/lib/student-types";

const TOP_NAV_SECTIONS: ReadonlyArray<{
  key: TeamCollabSection;
  label: string;
  icon: LucideIcon;
}> = [
  { key: "my-teams", label: "My Teams", icon: Users },
  { key: "team-members", label: "Team Members", icon: User },
  { key: "team-chat", label: "Team Chat", icon: MessageCircle },
  { key: "assigned-tasks", label: "Assigned Tasks", icon: CheckSquare },
  { key: "shared-documents", label: "Shared Documents", icon: Folder },
  { key: "team-activity", label: "Team Activity", icon: Activity },
  { key: "meetings-calendar", label: "Meetings & Calendar", icon: Calendar },
  { key: "task-management", label: "Task Management", icon: LayoutGrid },
];

interface TeamCollaborationClientProps {
  initialData: TeamCollaborationInitialData;
  notifications: NotificationItem[];
  unreadCount: number;
}

export default function TeamCollaborationClient({
  initialData,
  notifications,
  unreadCount,
}: TeamCollaborationClientProps) {
  const student = useStudentUser();

  const [activeSection, setActiveSection] =
    useState<TeamCollabSection>("my-teams");
  const [teams, setTeams] = useState<TeamSummary[]>(initialData.teams);
  const [workspace, setWorkspace] = useState<SelectedTeamWorkspace | null>(
    initialData.selectedWorkspace
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(
    initialData.selectedWorkspace?.team.id ?? initialData.teams[0]?.id ?? null
  );
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [joinTeamOpen, setJoinTeamOpen] = useState(false);
  const [teamSettingsOpen, setTeamSettingsOpen] = useState(false);
  const [projectDetailsOpen, setProjectDetailsOpen] = useState(false);
  const [quickAction, setQuickAction] = useState<
    "task" | "document" | "meeting" | "announcement" | null
  >(null);

  const syncWorkspaceInTeams = useCallback(
    (nextWs: SelectedTeamWorkspace) => {
      setWorkspace(nextWs);
      setSelectedTeamId(nextWs.team.id);
      setTeams((prev) => {
        const exists = prev.some((t) => t.id === nextWs.team.id);
        if (!exists) return [nextWs.team, ...prev];
        return prev.map((t) => (t.id === nextWs.team.id ? nextWs.team : t));
      });
    },
    []
  );

  const handleSelectTeam = useCallback(async (teamId: string) => {
    setSelectedTeamId(teamId);
    setLoadingWorkspace(true);
    try {
      const res = await fetch(`/api/student/teams/${teamId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        syncWorkspaceInTeams(json.workspace as SelectedTeamWorkspace);
      }
    } finally {
      setLoadingWorkspace(false);
    }
  }, [syncWorkspaceInTeams]);

  const totalUnreadChat = teams.reduce((sum, t) => sum + t.unreadChatCount, 0);

  return (
    <>
      <StudentTopHeader
        title="Team Collaboration"
        subtitle="Work together, share resources, manage tasks and coordinate your research project."
        notifications={notifications}
        unreadCount={unreadCount}
      />

      <main className="w-full flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-7">
        {/* TOP NAVIGATION: Eight Horizontal Cards */}
        <nav
          aria-label="Team collaboration sections"
          className="flex gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-8 lg:overflow-visible lg:pb-0"
        >
          {TOP_NAV_SECTIONS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.key;
            const showUnreadDot =
              item.key === "team-chat" && totalUnreadChat > 0 && !isActive;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveSection(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-w-[116px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl px-2.5 py-3 text-center transition focus-visible:outline-2 focus-visible:outline-[#087F83] lg:min-w-0 ${
                  isActive
                    ? "bg-[#087F83] text-white shadow-sm"
                    : "border border-[#DCE5E2] bg-white text-[#202B2F] shadow-xs hover:border-[#087F83]/60 hover:bg-[#F8F6F0]"
                }`}
              >
                <Icon
                  size={19}
                  className={isActive ? "text-white" : "text-[#202B2F]"}
                />
                <span className="text-[11px] font-bold leading-tight">
                  {item.label}
                </span>
                {showUnreadDot && (
                  <span
                    aria-label={`${totalUnreadChat} unread messages`}
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E5A52E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Section Body */}
        {activeSection === "my-teams" && (
          <MyTeamsOverview
            teams={teams}
            workspace={workspace}
            selectedTeamId={selectedTeamId}
            loadingWorkspace={loadingWorkspace}
            onSelectTeam={(id) => void handleSelectTeam(id)}
            onNavigateSection={setActiveSection}
            onOpenCreateTeam={() => setCreateTeamOpen(true)}
            onOpenJoinTeam={() => setJoinTeamOpen(true)}
            onOpenTeamSettings={() => setTeamSettingsOpen(true)}
            onOpenProjectDetails={() => setProjectDetailsOpen(true)}
            onOpenQuickAction={(act) => setQuickAction(act)}
          />
        )}

        {activeSection !== "my-teams" && !workspace && (
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-10 text-center shadow-sm">
            <Users size={28} className="mx-auto text-[#087F83]" />
            <h2 className="mt-3 text-lg font-extrabold text-[#202B2F]">
              No team selected
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[#536166]">
              Create or join a research team first to access members, chat,
              tasks, shared documents, activity logs, and meetings.
            </p>
            <button
              type="button"
              onClick={() => setCreateTeamOpen(true)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#06676A]"
            >
              <Plus size={15} />
              <span>Create Team</span>
            </button>
          </section>
        )}

        {activeSection === "team-members" && workspace && (
          <TeamMembersTab
            workspace={workspace}
            currentUserId={student.id}
            onWorkspaceUpdated={syncWorkspaceInTeams}
            onMessageMember={() => setActiveSection("team-chat")}
          />
        )}

        {activeSection === "team-chat" && workspace && (
          <TeamChatTab
            teams={teams}
            workspace={workspace}
            currentUserId={student.id}
            onSelectTeam={(id) => void handleSelectTeam(id)}
            onWorkspaceUpdated={syncWorkspaceInTeams}
          />
        )}

        {activeSection === "assigned-tasks" && workspace && (
          <AssignedTasksTab
            workspace={workspace}
            currentUserId={student.id}
            currentUserEmail={student.email}
            onWorkspaceUpdated={syncWorkspaceInTeams}
          />
        )}

        {activeSection === "shared-documents" && workspace && (
          <SharedDocumentsTab
            workspace={workspace}
            currentUserId={student.id}
            onWorkspaceUpdated={syncWorkspaceInTeams}
            onOpenUploadModal={() => setQuickAction("document")}
          />
        )}

        {activeSection === "team-activity" && workspace && (
          <TeamActivityTab workspace={workspace} />
        )}

        {activeSection === "meetings-calendar" && workspace && (
          <MeetingsCalendarTab
            workspace={workspace}
            onWorkspaceUpdated={syncWorkspaceInTeams}
            onOpenScheduleModal={() => setQuickAction("meeting")}
          />
        )}

        {activeSection === "task-management" && workspace && (
          <TaskManagementTab
            workspace={workspace}
            currentUserId={student.id}
            onWorkspaceUpdated={syncWorkspaceInTeams}
            onOpenCreateTask={() => setQuickAction("task")}
          />
        )}
      </main>

      {/* Modals */}
      <CreateTeamModal
        open={createTeamOpen}
        linkableProjects={initialData.linkableProjects}
        domains={initialData.domains}
        onClose={() => setCreateTeamOpen(false)}
        onCreated={(nextTeams, nextWorkspace) => {
          setTeams(nextTeams);
          setWorkspace(nextWorkspace);
          setSelectedTeamId(nextWorkspace.team.id);
        }}
      />

      <JoinTeamModal
        open={joinTeamOpen}
        onClose={() => setJoinTeamOpen(false)}
        onJoined={(nextTeams, nextWorkspace) => {
          setTeams(nextTeams);
          setWorkspace(nextWorkspace);
          setSelectedTeamId(nextWorkspace.team.id);
        }}
      />

      {workspace && (
        <>
          <TeamSettingsModal
            open={teamSettingsOpen}
            workspace={workspace}
            domains={initialData.domains}
            onClose={() => setTeamSettingsOpen(false)}
            onUpdated={syncWorkspaceInTeams}
          />

          <ProjectDetailsModal
            open={projectDetailsOpen}
            workspace={workspace}
            onClose={() => setProjectDetailsOpen(false)}
          />
        </>
      )}

      <QuickActionModals
        action={quickAction}
        workspace={workspace}
        onClose={() => setQuickAction(null)}
        onUpdated={syncWorkspaceInTeams}
      />
    </>
  );
}
