"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  TASK_PRIORITIES,
  type SelectedTeamWorkspace,
  type TaskStatus,
  type TeamTaskItem,
} from "@/lib/team-types";
import {
  formatTeamDate,
  getPriorityBadgeClass,
  getTaskStatusBadgeClass,
} from "@/components/student/team-collaboration/team-ui-utils";

interface TaskManagementTabProps {
  workspace: SelectedTeamWorkspace;
  currentUserId: string;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
  onOpenCreateTask: () => void;
}

const KANBAN_COLUMNS: ReadonlyArray<{
  key: "To Do" | "In Progress" | "Completed";
  title: string;
  accent: string;
}> = [
  { key: "To Do", title: "To Do", accent: "border-t-[#087F83]" },
  {
    key: "In Progress",
    title: "In Progress",
    accent: "border-t-blue-500",
  },
  {
    key: "Completed",
    title: "Completed",
    accent: "border-t-emerald-600",
  },
];

export default function TaskManagementTab({
  workspace,
  currentUserId,
  onWorkspaceUpdated,
  onOpenCreateTask,
}: TaskManagementTabProps) {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [commentTask, setCommentTask] = useState<TeamTaskItem | null>(null);
  const [commentText, setCommentText] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.tasks.filter((t) => {
      const sOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const pOk = priorityFilter === "All" || t.priority === priorityFilter;
      const aOk =
        assigneeFilter === "All" || t.assignedToName === assigneeFilter;
      return sOk && pOk && aOk;
    });
  }, [workspace.tasks, search, priorityFilter, assigneeFilter]);

  async function moveTask(taskId: string, status: TaskStatus) {
    setBusyId(taskId);
    try {
      const res = await fetch(`/api/student/teams/${workspace.team.id}/tasks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, status }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteTask(taskId: string) {
    setBusyId(taskId);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/tasks?taskId=${taskId}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!commentTask || !commentText.trim()) return;
    setBusyId(commentTask.id);
    try {
      const res = await fetch(`/api/student/teams/${workspace.team.id}/tasks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: commentTask.id,
          commentText,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        const nextWs = json.workspace as SelectedTeamWorkspace;
        onWorkspaceUpdated(nextWs);
        const refreshed = nextWs.tasks.find((t) => t.id === commentTask.id);
        if (refreshed) setCommentTask(refreshed);
        setCommentText("");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-5">
      {/* Header & Filters */}
      <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#202B2F]">
              Team Task Management ({workspace.tasks.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#536166]">
              Shared Kanban board for {workspace.team.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateTask}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
          >
            <Plus size={14} />
            <span>Create Task</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#536166]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team tasks..."
              className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087F83]"
            />
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-xs font-semibold text-[#202B2F]"
          >
            <option value="All">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-xs font-semibold text-[#202B2F]"
          >
            <option value="All">All Team Members</option>
            {workspace.members.map((m) => (
              <option key={m.id} value={m.fullName}>
                {m.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3-Column Kanban Board */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {KANBAN_COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) =>
            col.key === "In Progress"
              ? t.status === "In Progress" || t.status === "Submitted"
              : t.status === col.key
          );
          return (
            <div
              key={col.key}
              className={`rounded-2xl border border-[#DCE5E2] border-t-4 ${col.accent} bg-white p-4 shadow-sm`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#202B2F]">
                  {col.title}
                </h3>
                <span className="rounded-full bg-[#F8F6F0] px-2.5 py-0.5 text-xs font-bold text-[#536166]">
                  {colTasks.length}
                </span>
              </div>

              {colTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DCE5E2] bg-[#F8F6F0]/50 p-6 text-center text-xs text-[#536166]">
                  No tasks in {col.title}
                </div>
              ) : (
                <ul className="space-y-3">
                  {colTasks.map((task) => {
                    const canDelete =
                      workspace.isLeader ||
                      task.assignedByUserId === currentUserId;
                    return (
                      <li
                        key={task.id}
                        className="rounded-xl border border-[#E5ECE9] bg-[#F8F6F0]/55 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getPriorityBadgeClass(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                          {task.status === "Submitted" && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getTaskStatusBadgeClass(
                                task.status
                              )}`}
                            >
                              Submitted
                            </span>
                          )}
                        </div>

                        <h4 className="mt-2 text-sm font-extrabold text-[#202B2F]">
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#536166]">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#536166]">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <User size={12} className="text-[#087F83]" />
                            {task.assignedToName}
                          </span>
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={12} />
                              {formatTeamDate(task.dueDate)}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECEA] pt-2.5">
                          <select
                            aria-label={`Move ${task.title}`}
                            value={task.status}
                            disabled={busyId === task.id}
                            onChange={(e) =>
                              void moveTask(
                                task.id,
                                e.target.value as TaskStatus
                              )
                            }
                            className="rounded-lg border border-[#DCE5E2] bg-white px-2 py-1 text-[11px] font-bold text-[#202B2F]"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Submitted">Submitted</option>
                            <option value="Completed">Completed</option>
                          </select>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setCommentTask(task)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] bg-white px-2 py-1 text-[11px] font-semibold text-[#536166] hover:text-[#087F83]"
                            >
                              <MessageSquare size={12} />
                              <span>{task.comments.length}</span>
                            </button>

                            {canDelete && (
                              <button
                                type="button"
                                disabled={busyId === task.id}
                                onClick={() => void handleDeleteTask(task.id)}
                                aria-label={`Delete ${task.title}`}
                                className="rounded-lg border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Task Comments Modal */}
      {commentTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h3 className="text-base font-extrabold text-[#202B2F]">
                Task Comments
              </h3>
              <button
                type="button"
                onClick={() => setCommentTask(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-xs font-bold text-[#087F83]">
              {commentTask.title}
            </p>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {commentTask.comments.length === 0 ? (
                <p className="text-xs text-[#536166]">No comments yet.</p>
              ) : (
                commentTask.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0] p-3 text-xs"
                  >
                    <p className="font-bold text-[#202B2F]">{c.authorName}</p>
                    <p className="mt-0.5 text-[#536166]">{c.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddComment} className="mt-4 flex gap-2">
              <input
                type="text"
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 rounded-xl border border-[#DCE5E2] px-3 py-2 text-xs outline-none focus:border-[#087F83]"
              />
              <button
                type="submit"
                disabled={busyId === commentTask.id}
                className="rounded-xl bg-[#087F83] px-3.5 py-2 text-xs font-bold text-white"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
