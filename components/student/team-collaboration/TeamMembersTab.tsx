"use client";

import { useState } from "react";
import {
  Building2,
  Calendar,
  MessageSquare,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  TEAM_ROLES,
  type SelectedTeamWorkspace,
  type TeamRole,
} from "@/lib/team-types";
import {
  formatTeamDate,
  getInitials,
} from "@/components/student/team-collaboration/team-ui-utils";

interface TeamMembersTabProps {
  workspace: SelectedTeamWorkspace;
  currentUserId: string;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
  onMessageMember: () => void;
}

export default function TeamMembersTab({
  workspace,
  currentUserId,
  onWorkspaceUpdated,
  onMessageMember,
}: TeamMembersTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [skills, setSkills] = useState("");
  const [role, setRole] = useState<TeamRole>("Research Member");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/members`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            fullName,
            institution,
            department,
            skills,
            role,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to add member.");
        return;
      }
      onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      setEmail("");
      setFullName("");
      setInstitution("");
      setDepartment("");
      setSkills("");
      setShowAddForm(false);
    } catch {
      setError("Network error while adding member.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(memberId: string, nextRole: TeamRole) {
    const res = await fetch(
      `/api/student/teams/${workspace.team.id}/members`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, role: nextRole }),
      }
    );
    const json = await res.json();
    if (res.ok && json.success && json.workspace) {
      onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
    }
  }

  async function handleRemoveMember(memberId: string) {
    const res = await fetch(
      `/api/student/teams/${workspace.team.id}/members?memberId=${memberId}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (res.ok && json.success && json.workspace) {
      onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#202B2F]">
            Team Members – {workspace.team.name}
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">
            {workspace.members.length} authorized{" "}
            {workspace.members.length === 1 ? "member" : "members"} collaborating
            on {workspace.team.projectTitle}
          </p>
        </div>

        {workspace.isLeader && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#06676A]"
          >
            <UserPlus size={15} />
            <span>{showAddForm ? "Close Form" : "Add Member"}</span>
          </button>
        )}
      </div>

      {showAddForm && workspace.isLeader && (
        <form
          onSubmit={handleAddMember}
          className="rounded-2xl border border-[#B9DAD5] bg-white p-5 shadow-sm"
        >
          <h3 className="text-sm font-extrabold text-[#202B2F]">
            Add or Invite Team Member
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@college.edu"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Full Name (auto-filled if registered)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Team Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as TeamRole)}
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              >
                {TEAM_ROLES.filter((r) => r !== "Team Leader").map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Institution
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Institution name"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Computer Science"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                Skills (comma separated)
              </label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Python, UI Design, Data Analysis"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold text-[#202B2F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
            >
              <Plus size={14} />
              <span>{submitting ? "Adding..." : "Add to Team"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {workspace.members.map((member) => {
          const isMe = member.userId === currentUserId;
          return (
            <article
              key={member.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#087F83] text-xs font-extrabold text-white">
                      {getInitials(member.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[#202B2F]">
                        {member.fullName}{" "}
                        {isMe && (
                          <span className="text-[11px] font-semibold text-[#087F83]">
                            (You)
                          </span>
                        )}
                      </h3>
                      <p className="truncate text-xs text-[#536166]">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      member.role === "Team Leader"
                        ? "bg-[#E5A52E] text-[#202B2F]"
                        : "bg-[#E4EFEC] text-[#087F83]"
                    }`}
                  >
                    {member.role}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#536166]">
                  <p className="flex items-center gap-2">
                    <Building2 size={14} className="shrink-0 text-[#087F83]" />
                    <span className="truncate">
                      {member.institution} • {member.department}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar size={14} className="shrink-0 text-[#087F83]" />
                    <span>Joined {formatTeamDate(member.joinedAt)}</span>
                  </p>
                </div>

                {member.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-[#F8F6F0] px-2 py-0.5 text-[11px] font-semibold text-[#202B2F] ring-1 ring-[#DCE5E2]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-3">
                <button
                  type="button"
                  onClick={onMessageMember}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#087F83] bg-white px-3 py-1.5 text-xs font-bold text-[#087F83] transition hover:bg-[#E4EFEC]"
                >
                  <MessageSquare size={13} />
                  <span>Message</span>
                </button>

                {workspace.isLeader && member.role !== "Team Leader" && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={`Role for ${member.fullName}`}
                      value={member.role}
                      onChange={(e) =>
                        void handleRoleChange(
                          member.id,
                          e.target.value as TeamRole
                        )
                      }
                      className="rounded-lg border border-[#DCE5E2] bg-[#F8F6F0] px-2 py-1 text-[11px] font-semibold text-[#202B2F]"
                    >
                      {TEAM_ROLES.filter((r) => r !== "Team Leader").map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleRemoveMember(member.id)}
                      aria-label={`Remove ${member.fullName}`}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {workspace.members.length === 0 && (
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center">
          <Users size={24} className="mx-auto text-[#087F83]" />
          <p className="mt-2 text-sm font-bold text-[#202B2F]">
            No team members found
          </p>
        </div>
      )}
    </section>
  );
}
