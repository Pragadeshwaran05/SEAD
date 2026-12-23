"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckSquare,
  MessageSquare,
  Send,
  User,
  X,
} from "lucide-react";
import type {
  SelectedTeamWorkspace,
  TaskStatus,
  TeamTaskItem,
} from "@/lib/team-types";
import {
  formatTeamDate,
  getPriorityBadgeClass,
  getTaskStatusBadgeClass,
} from "@/components/student/team-collaboration/team-ui-utils";

interface AssignedTasksTabProps {
  workspace: SelectedTeamWorkspace;
  currentUserId: string;
  currentUserEmail: string;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
}

export default function AssignedTasksTab({
  workspace,
  currentUserId,
  currentUserEmail,
  onWorkspaceUpdated,
}: AssignedTasksTabProps) {
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [submittingTask, setSubmittingTask] = useState<TeamTaskItem | null>(
    null
  );
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [feedbackTask, setFeedbackTask] = useState<TeamTaskItem | null>(null);
  const [saving, setSaving] = useState(false);

  const myTasks = useMemo(() => {
    const emailLower = currentUserEmail.toLowerCase();
    return workspace.tasks.filter(
      (t) =>
        t.assignedToUserId === currentUserId ||
        (t.assignedToEmail && t.assignedToEmail.toLowerCase() === emailLower)
    );
  }, [workspace.tasks, currentUserId, currentUserEmail]);

  const filteredTasks = useMemo(() => {
    if (statusFilter === "All") return myTasks;
    return myTasks.filter((t) => t.status === statusFilter);
  }, [myTasks, statusFilter]);

  async function handleStatusChange(taskId: string, status: TaskStatus) {
    setSaving(true);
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
      setSaving(false);
    }
  }

  async function handleSubmitWork(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!submittingTask) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/student/teams/${workspace.team.id}/tasks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: submittingTask.id,
          status: "Submitted",
          submissionNotes,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
        setSubmittingTask(null);
        setSubmissionNotes("");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#202B2F]">
            Assigned Tasks ({myTasks.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">
            Personal tasks assigned to you in {workspace.team.name}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", "To Do", "In Progress", "Submitted", "Completed"].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === st
                    ? "bg-[#087F83] text-white"
                    : "border border-[#DCE5E2] bg-white text-[#536166] hover:bg-[#F8F6F0]"
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-10 text-center shadow-sm">
          <CheckSquare size={28} className="mx-auto text-[#087F83]" />
          <h3 className="mt-3 text-base font-bold text-[#202B2F]">
            No assigned tasks
          </h3>
          <p className="mt-1 text-xs text-[#536166]">
            Tasks assigned to you in {workspace.team.name} will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTasks.map((task) => (
            <article
              key={task.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getTaskStatusBadgeClass(
                      task.status
                    )}`}
                  >
                    {task.status}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getPriorityBadgeClass(
                      task.priority
                    )}`}
                  >
                    {task.priority} Priority
                  </span>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-[#202B2F]">
                  {task.title}
                </h3>
                {task.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#536166]">
                    {task.description}
                  </p>
                )}

                <div className="mt-4 space-y-1.5 text-xs text-[#536166]">
                  <p>
                    <strong className="text-[#202B2F]">Project:</strong>{" "}
                    {task.projectTitle || workspace.team.projectTitle}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <User size={13} className="text-[#087F83]" />
                    <span>Assigned by {task.assignedByName}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#087F83]" />
                    <span>
                      Due:{" "}
                      {task.dueDate
                        ? formatTeamDate(task.dueDate)
                        : "No due date"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-3.5">
                <select
                  aria-label={`Update status for ${task.title}`}
                  value={task.status}
                  disabled={saving}
                  onChange={(e) =>
                    void handleStatusChange(
                      task.id,
                      e.target.value as TaskStatus
                    )
                  }
                  className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] px-3 py-1.5 text-xs font-bold text-[#202B2F] outline-none focus:border-[#087F83]"
                >
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Completed">Completed</option>
                </select>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackTask(task)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-3 py-1.5 text-xs font-bold text-[#202B2F] hover:bg-[#F8F6F0]"
                  >
                    <MessageSquare size={13} />
                    <span>View Feedback</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittingTask(task);
                      setSubmissionNotes(task.submissionNotes ?? "");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#06676A]"
                  >
                    <Send size={13} />
                    <span>Submit Work</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Submit Work Modal */}
      {submittingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h3 className="text-base font-extrabold text-[#202B2F]">
                Submit Task Work
              </h3>
              <button
                type="button"
                onClick={() => setSubmittingTask(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitWork} className="mt-4 space-y-4">
              <p className="text-xs font-bold text-[#087F83]">
                {submittingTask.title}
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#202B2F]">
                  Work Summary / Deliverable Notes
                </label>
                <textarea
                  rows={4}
                  required
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="Describe your completed deliverable, test results, or document link."
                  className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubmittingTask(null)}
                  className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
                >
                  {saving ? "Submitting..." : "Mark Submitted"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Feedback Modal */}
      {feedbackTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h3 className="text-base font-extrabold text-[#202B2F]">
                Task Feedback &amp; Comments
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackTask(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p className="font-bold text-[#202B2F]">{feedbackTask.title}</p>
              <div className="rounded-xl bg-[#F8F6F0] p-3">
                <p className="font-bold text-[#087F83]">Leader / Mentor Note</p>
                <p className="mt-1 text-[#536166]">
                  {feedbackTask.feedback || "No formal review feedback yet."}
                </p>
              </div>
              {feedbackTask.comments.length > 0 && (
                <div className="space-y-2">
                  <p className="font-bold text-[#202B2F]">Comments</p>
                  {feedbackTask.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-[#EDF2F0] p-2.5"
                    >
                      <p className="font-bold text-[#202B2F]">{c.authorName}</p>
                      <p className="mt-0.5 text-[#536166]">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
