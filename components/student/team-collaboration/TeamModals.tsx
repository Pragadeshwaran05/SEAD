"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  KeyRound,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  DOCUMENT_CATEGORIES,
  MAX_MEMBERS_OPTIONS,
  TASK_PRIORITIES,
  TEAM_STATUSES,
  TEAM_VISIBILITIES,
  type DocumentCategory,
  type JoinTeamPreview,
  type LinkableProjectOption,
  type MeetingMode,
  type SelectedTeamWorkspace,
  type TaskPriority,
  type TeamStatus,
  type TeamSummary,
  type TeamVisibility,
} from "@/lib/team-types";
import { formatTeamDate } from "@/components/student/team-collaboration/team-ui-utils";

export function CreateTeamModal({
  open,
  linkableProjects,
  domains,
  onClose,
  onCreated,
}: {
  open: boolean;
  linkableProjects: LinkableProjectOption[];
  domains: string[];
  onClose: () => void;
  onCreated: (teams: TeamSummary[], workspace: SelectedTeamWorkspace) => void;
}) {
  const [name, setName] = useState("");
  const [linkedProjectId, setLinkedProjectId] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [researchDomain, setResearchDomain] = useState("");
  const [description, setDescription] = useState("");
  const [objectives, setObjectives] = useState("");
  const [maxMembers, setMaxMembers] = useState<number>(5);
  const [visibility, setVisibility] = useState<TeamVisibility>("Private");
  const [joinRequestsEnabled, setJoinRequestsEnabled] = useState<boolean>(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    teamName: string;
    teamCode: string;
    invitationCode: string | null;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<"teamCode" | "invite" | null>(
    null
  );

  if (!open) return null;

  function resetAndClose() {
    setName("");
    setLinkedProjectId("");
    setProjectTitle("");
    setResearchDomain("");
    setDescription("");
    setObjectives("");
    setMaxMembers(5);
    setVisibility("Private");
    setJoinRequestsEnabled(true);
    setError(null);
    setCreatedResult(null);
    setCopiedField(null);
    onClose();
  }

  function handleSelectProject(id: string) {
    setLinkedProjectId(id);
    const found = linkableProjects.find((p) => p.id === id);
    if (found) {
      setProjectTitle(found.title);
      setResearchDomain(found.domain);
    } else if (!id) {
      setProjectTitle("");
      setResearchDomain("");
    }
  }

  async function handleCopy(value: string, field: "teamCode" | "invite") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/student/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          linkedProjectId: linkedProjectId || null,
          projectTitle,
          researchDomain,
          description,
          objectives,
          maxMembers,
          visibility,
          joinRequestsEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to create team.");
        return;
      }
      onCreated(
        json.teams as TeamSummary[],
        json.workspace as SelectedTeamWorkspace
      );
      setCreatedResult({
        teamName: (json.workspace as SelectedTeamWorkspace).team.name,
        teamCode: String(
          json.teamCode ??
            (json.workspace as SelectedTeamWorkspace).team.teamCode ??
            ""
        ),
        invitationCode:
          typeof json.invitationCode === "string" ? json.invitationCode : null,
      });
    } catch {
      setError("Network error while creating team.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create research team"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
          <div>
            <h2 className="text-base font-extrabold text-[#202B2F]">
              Create Research Team
            </h2>
            <p className="mt-0.5 text-xs text-[#536166]">
              You will automatically be assigned as the Team Leader.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#536166] hover:bg-[#F8F6F0]"
          >
            <X size={18} />
          </button>
        </div>

        {createdResult ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-[#B9DAD5] bg-[#E4EFEC]/70 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#087F83]">
                <Check size={17} />
                <span>Team &ldquo;{createdResult.teamName}&rdquo; created</span>
              </div>
              <p className="mt-1 text-xs text-[#536166]">
                Your team is now active in My Teams. Share the Team ID or
                invitation code below with your teammates.
              </p>
            </div>

            {createdResult.teamCode && (
              <div className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#536166]">
                  Unique Team ID
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-extrabold text-[#202B2F]">
                    {createdResult.teamCode}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(createdResult.teamCode, "teamCode")
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]"
                  >
                    {copiedField === "teamCode" ? (
                      <>
                        <Check size={13} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {createdResult.invitationCode && (
              <div className="rounded-xl border border-[#E5A52E]/40 bg-[#F8EBCF]/45 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#76500D]">
                  One-Time Invitation Code (valid 7 days)
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-extrabold text-[#202B2F]">
                    {createdResult.invitationCode}
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        createdResult.invitationCode ?? "",
                        "invite"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5A52E]/60 bg-white px-2.5 py-1 text-xs font-bold text-[#76500D] hover:bg-[#F8EBCF]"
                  >
                    {copiedField === "invite" ? (
                      <>
                        <Check size={13} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[#536166]">
                  Save this code now. For security, only a masked hint is stored
                  after closing.
                </p>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl bg-[#087F83] px-5 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-3 rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/55 p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#087F83]">
                Team Information
              </h3>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                  Team Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., AI Healthcare Research Group"
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                  Research Project
                </label>
                {linkableProjects.length > 0 ? (
                  <select
                    value={linkedProjectId}
                    onChange={(e) => handleSelectProject(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
                  >
                    <option value="">
                      Select your project or enter custom title below
                    </option>
                    {linkableProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.source === "submission" ? "Proposal" : "Project"}]{" "}
                        {p.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="mb-1.5 text-[11px] text-[#536166]">
                    No submitted projects found yet. Enter your project title
                    below.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                    Project Title <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="Enter research project title"
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                    Research Domain <span className="text-red-600">*</span>
                  </label>
                  <select
                    required
                    value={researchDomain}
                    onChange={(e) => setResearchDomain(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm outline-none focus:border-[#087F83]"
                  >
                    <option value="">Select research domain</option>
                    {domains.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                  Team Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the research scope and how teammates will collaborate (min. 10 characters)"
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                  Team Objectives{" "}
                  <span className="font-normal text-[#536166]">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder="Key milestones, deliverables, or target publication goals"
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/55 p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#087F83]">
                Team Settings
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                    Max Members
                  </label>
                  <select
                    value={maxMembers}
                    onChange={(e) => setMaxMembers(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm outline-none focus:border-[#087F83]"
                  >
                    {MAX_MEMBERS_OPTIONS.map((count) => (
                      <option key={count} value={count}>
                        {count} members
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                    Team Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as TeamVisibility)
                    }
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm outline-none focus:border-[#087F83]"
                  >
                    {TEAM_VISIBILITIES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#202B2F]">
                    Allow Join Requests
                  </label>
                  <select
                    value={joinRequestsEnabled ? "yes" : "no"}
                    onChange={(e) =>
                      setJoinRequestsEnabled(e.target.value === "yes")
                    }
                    className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm outline-none focus:border-[#087F83]"
                  >
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold text-[#202B2F] hover:bg-[#F8F6F0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#087F83] px-5 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
              >
                {saving ? "Creating..." : "Create Team"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function JoinTeamModal({
  open,
  onClose,
  onJoined,
}: {
  open: boolean;
  onClose: () => void;
  onJoined: (teams: TeamSummary[], workspace: SelectedTeamWorkspace) => void;
}) {
  const [mode, setMode] = useState<"teamId" | "invitation">("teamId");
  const [teamQuery, setTeamQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [preview, setPreview] = useState<JoinTeamPreview | null>(null);
  const [requestMessage, setRequestMessage] = useState("");
  const [invitationCode, setInvitationCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!open) return null;

  function resetAndClose() {
    setMode("teamId");
    setTeamQuery("");
    setPreview(null);
    setRequestMessage("");
    setInvitationCode("");
    setError(null);
    setSuccessMessage(null);
    onClose();
  }

  async function handleFindTeam(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setPreview(null);
    if (!teamQuery.trim()) {
      setError("Enter a Team ID to search.");
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(
        `/api/student/teams/join?query=${encodeURIComponent(teamQuery.trim())}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.preview) {
        setError(json.message || "Team not found.");
        return;
      }
      setPreview(json.preview as JoinTeamPreview);
    } catch {
      setError("Network error while searching for team.");
    } finally {
      setSearching(false);
    }
  }

  async function handleRequestToJoin() {
    if (!preview) return;
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/teams/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "teamId",
          teamQuery: preview.teamCode || preview.teamId,
          message: requestMessage,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Unable to submit join request.");
        return;
      }
      setPreview({ ...preview, hasPendingRequest: true });
      setRequestMessage("");
      setSuccessMessage(
        json.message ||
          "Join request sent. You will be added once the Team Leader approves."
      );
    } catch {
      setError("Network error while submitting join request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinByInvitation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/teams/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "invitation",
          invitationCode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Invalid or expired invitation code.");
        return;
      }
      if (json.joined && json.teams && json.workspace) {
        onJoined(
          json.teams as TeamSummary[],
          json.workspace as SelectedTeamWorkspace
        );
      }
      setSuccessMessage(json.message || "Successfully joined the team!");
      setInvitationCode("");
    } catch {
      setError("Network error while joining with invitation code.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Join research team"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
          <div>
            <h2 className="text-base font-extrabold text-[#202B2F]">
              Join Research Team
            </h2>
            <p className="mt-0.5 text-xs text-[#536166]">
              Find a team by Team ID or join immediately with an invitation
              code.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#536166] hover:bg-[#F8F6F0]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Option Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F8F6F0] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("teamId");
              setError(null);
              setSuccessMessage(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
              mode === "teamId"
                ? "bg-[#087F83] text-white shadow-xs"
                : "text-[#536166] hover:text-[#202B2F]"
            }`}
          >
            <Search size={14} />
            <span>Join using Team ID</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("invitation");
              setError(null);
              setSuccessMessage(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
              mode === "invitation"
                ? "bg-[#087F83] text-white shadow-xs"
                : "text-[#536166] hover:text-[#202B2F]"
            }`}
          >
            <KeyRound size={14} />
            <span>Join through Invitation</span>
          </button>
        </div>

        {mode === "teamId" ? (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleFindTeam} className="flex gap-2">
              <input
                type="text"
                value={teamQuery}
                onChange={(e) => setTeamQuery(e.target.value)}
                placeholder="Enter Team ID (e.g., SEAD-TM-4821)"
                aria-label="Team ID"
                className="flex-1 rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm outline-none focus:border-[#087F83]"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
              >
                <Search size={14} />
                <span>{searching ? "Finding..." : "Find Team"}</span>
              </button>
            </form>

            {preview && (
              <div className="space-y-3 rounded-xl border border-[#B9DAD5] bg-[#F8F6F0]/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#202B2F]">
                        {preview.name}
                      </h3>
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#087F83] ring-1 ring-[#DCE5E2]">
                        {preview.teamCode}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[#536166]">
                      {preview.projectTitle}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">
                    {preview.status}
                  </span>
                </div>

                {preview.description && (
                  <p className="text-xs leading-relaxed text-[#202B2F]">
                    {preview.description}
                  </p>
                )}

                <dl className="grid grid-cols-2 gap-2.5 rounded-lg border border-[#DCE5E2] bg-white p-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-[10px] font-semibold uppercase text-[#536166]">
                      Domain
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#202B2F]">
                      {preview.researchDomain}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase text-[#536166]">
                      Team Leader
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#202B2F]">
                      {preview.leaderName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase text-[#536166]">
                      Members
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#202B2F]">
                      {preview.memberCount} / {preview.maxMembers}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase text-[#536166]">
                      Available Seats
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#087F83]">
                      {preview.availableSeats}
                    </dd>
                  </div>
                </dl>

                {preview.alreadyMember ? (
                  <p className="rounded-lg bg-[#E4EFEC] px-3 py-2 text-xs font-bold text-[#087F83]">
                    You are already a member of this team.
                  </p>
                ) : preview.hasPendingRequest ? (
                  <p className="rounded-lg bg-[#F8EBCF] px-3 py-2 text-xs font-bold text-[#76500D]">
                    Your join request is pending Team Leader approval.
                  </p>
                ) : preview.availableSeats <= 0 ? (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                    This team has reached its maximum member capacity.
                  </p>
                ) : preview.status !== "Active" ? (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                    This team is currently {preview.status} and not accepting
                    new members.
                  </p>
                ) : !preview.joinRequestsEnabled ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8EBCF] px-3 py-2 text-xs text-[#76500D]">
                    <span className="font-semibold">
                      This team requires an invitation code from the leader.
                    </span>
                    <button
                      type="button"
                      onClick={() => setMode("invitation")}
                      className="rounded-lg bg-white px-2.5 py-1 font-bold text-[#087F83] ring-1 ring-[#087F83]/30"
                    >
                      Enter Invitation Code
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={requestMessage}
                      onChange={(e) => setRequestMessage(e.target.value)}
                      placeholder="Optional note to the Team Leader (e.g., your research interest or skills)"
                      className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-xs outline-none focus:border-[#087F83]"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleRequestToJoin()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
                      >
                        <UserPlus size={14} />
                        <span>
                          {submitting ? "Sending Request..." : "Request to Join"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleJoinByInvitation} className="mt-4 space-y-4">
            <div className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-4">
              <label className="mb-1.5 block text-xs font-semibold text-[#202B2F]">
                Invitation Code <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={invitationCode}
                onChange={(e) => setInvitationCode(e.target.value)}
                placeholder="e.g., SEAD-INV-A1B2C3D4"
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-[#087F83]"
              />
              <p className="mt-1.5 text-[11px] text-[#536166]">
                Enter the code shared by the Team Leader to join immediately if
                the code is active and seats are available.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold text-[#202B2F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-5 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
              >
                <Users size={14} />
                <span>{submitting ? "Validating..." : "Join Team"}</span>
              </button>
            </div>
          </form>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          >
            {error}
          </p>
        )}

        {successMessage && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#B9DAD5] bg-[#E4EFEC] px-3 py-2.5 text-xs font-bold text-[#087F83]">
            <span className="inline-flex items-center gap-1.5">
              <Check size={14} />
              <span>{successMessage}</span>
            </span>
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg bg-[#087F83] px-3 py-1 text-[11px] font-bold text-white"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function TeamSettingsModal({
  open,
  workspace,
  domains,
  onClose,
  onUpdated,
}: {
  open: boolean;
  workspace: SelectedTeamWorkspace;
  domains: string[];
  onClose: () => void;
  onUpdated: (workspace: SelectedTeamWorkspace) => void;
}) {
  const [name, setName] = useState(workspace.team.name);
  const [projectTitle, setProjectTitle] = useState(
    workspace.team.projectTitle
  );
  const [researchDomain, setResearchDomain] = useState(
    workspace.team.researchDomain
  );
  const [status, setStatus] = useState<TeamStatus>(workspace.team.status);
  const [description, setDescription] = useState(workspace.team.description);
  const [objectives, setObjectives] = useState(
    workspace.team.objectives ?? ""
  );
  const [maxMembers, setMaxMembers] = useState<number>(
    workspace.team.maxMembers || 6
  );
  const [visibility, setVisibility] = useState<TeamVisibility>(
    workspace.team.visibility ?? "Private"
  );
  const [joinRequestsEnabled, setJoinRequestsEnabled] = useState<boolean>(
    workspace.team.joinRequestsEnabled ?? true
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteDays, setInviteDays] = useState<number>(7);
  const [generatingInvite, setGeneratingInvite] = useState(false);
  const [newInviteCode, setNewInviteCode] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setName(workspace.team.name);
    setProjectTitle(workspace.team.projectTitle);
    setResearchDomain(workspace.team.researchDomain);
    setStatus(workspace.team.status);
    setDescription(workspace.team.description);
    setObjectives(workspace.team.objectives ?? "");
    setMaxMembers(workspace.team.maxMembers || 6);
    setVisibility(workspace.team.visibility ?? "Private");
    setJoinRequestsEnabled(workspace.team.joinRequestsEnabled ?? true);
    setError(null);
    setNewInviteCode(null);
  }, [workspace.team, open]);

  if (!open) return null;

  async function copyText(val: string, key: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/student/teams/${workspace.team.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          projectTitle,
          researchDomain,
          status,
          description,
          objectives,
          maxMembers,
          visibility,
          joinRequestsEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to update team settings.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
      onClose();
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateInvite() {
    setError(null);
    setGeneratingInvite(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/invitations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expiresInDays: inviteDays }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to generate invitation code.");
        return;
      }
      setNewInviteCode(String(json.invitationCode ?? ""));
      onUpdated(json.workspace as SelectedTeamWorkspace);
    } catch {
      setError("Network error while generating invitation code.");
    } finally {
      setGeneratingInvite(false);
    }
  }

  async function handleRevokeInvite(invitationId: string) {
    setError(null);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/invitations?invitationId=${encodeURIComponent(invitationId)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to revoke invitation.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
    } catch {
      setError("Network error while revoking invitation.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Team settings"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
          <h2 className="text-base font-extrabold text-[#202B2F]">
            Team Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-[#536166] hover:bg-[#F8F6F0]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          {!workspace.isLeader && (
            <p className="rounded-xl bg-[#F8EBCF] px-3 py-2 text-xs font-semibold text-[#76500D]">
              Only the Team Leader can modify team settings or manage
              invitations.
            </p>
          )}

          {workspace.team.teamCode && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] px-3.5 py-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase text-[#536166]">
                  Team ID
                </p>
                <p className="font-mono text-xs font-extrabold text-[#202B2F]">
                  {workspace.team.teamCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyText(workspace.team.teamCode, "tid")}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]"
              >
                {copiedKey === "tid" ? (
                  <>
                    <Check size={13} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Team Name
            </label>
            <input
              type="text"
              disabled={!workspace.isLeader}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Project Title
            </label>
            <input
              type="text"
              disabled={!workspace.isLeader}
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Research Domain
              </label>
              <select
                disabled={!workspace.isLeader}
                value={researchDomain}
                onChange={(e) => setResearchDomain(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                {domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Status</label>
              <select
                disabled={!workspace.isLeader}
                value={status}
                onChange={(e) => setStatus(e.target.value as TeamStatus)}
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                {TEAM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Max Members
              </label>
              <select
                disabled={!workspace.isLeader}
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                {MAX_MEMBERS_OPTIONS.map((count) => (
                  <option
                    key={count}
                    value={count}
                    disabled={count < workspace.team.memberCount}
                  >
                    {count} members
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Visibility
              </label>
              <select
                disabled={!workspace.isLeader}
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as TeamVisibility)
                }
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                {TEAM_VISIBILITIES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Join Requests
              </label>
              <select
                disabled={!workspace.isLeader}
                value={joinRequestsEnabled ? "yes" : "no"}
                onChange={(e) =>
                  setJoinRequestsEnabled(e.target.value === "yes")
                }
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
              >
                <option value="yes">Enabled</option>
                <option value="no">Disabled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Description
            </label>
            <textarea
              rows={2}
              disabled={!workspace.isLeader}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Team Objectives
            </label>
            <textarea
              rows={2}
              disabled={!workspace.isLeader}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              placeholder="Optional team objectives and deliverables"
              className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          {workspace.isLeader && (
            <div className="space-y-3 rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-[#087F83]" />
                  <h3 className="text-xs font-extrabold text-[#202B2F]">
                    Invitation Codes
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Invitation validity days"
                    value={inviteDays}
                    onChange={(e) => setInviteDays(Number(e.target.value))}
                    className="rounded-lg border border-[#DCE5E2] bg-white px-2 py-1 text-[11px] font-semibold"
                  >
                    <option value={1}>1 day</option>
                    <option value={7}>7 days</option>
                    <option value={14}>14 days</option>
                    <option value={30}>30 days</option>
                  </select>
                  <button
                    type="button"
                    disabled={generatingInvite}
                    onClick={() => void handleGenerateInvite()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
                  >
                    <KeyRound size={12} />
                    <span>
                      {generatingInvite ? "Generating..." : "Generate Code"}
                    </span>
                  </button>
                </div>
              </div>

              {newInviteCode && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5A52E]/50 bg-[#F8EBCF]/60 px-3 py-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#76500D]">
                      New Invitation Code (copy now)
                    </p>
                    <code className="font-mono text-xs font-extrabold text-[#202B2F]">
                      {newInviteCode}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(newInviteCode, "newInv")}
                    className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-bold text-[#76500D] ring-1 ring-[#E5A52E]/50"
                  >
                    {copiedKey === "newInv" ? (
                      <>
                        <Check size={12} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {workspace.invitations.length === 0 ? (
                <p className="text-[11px] text-[#536166]">
                  No invitation codes generated yet.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {workspace.invitations.map((inv) => {
                    const expired =
                      new Date(inv.expiresAt).getTime() <= Date.now();
                    return (
                      <li
                        key={inv.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#DCE5E2] bg-white px-3 py-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-[#202B2F]">
                            {inv.codeHint}
                          </span>
                          <span className="ml-2 text-[#536166]">
                            Expires {formatTeamDate(inv.expiresAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              !inv.isActive
                                ? "bg-slate-100 text-slate-600"
                                : expired
                                ? "bg-red-50 text-red-700"
                                : "bg-[#E4EFEC] text-[#087F83]"
                            }`}
                          >
                            {!inv.isActive
                              ? "Revoked"
                              : expired
                              ? "Expired"
                              : "Active"}
                          </span>
                          {inv.isActive && !expired && (
                            <button
                              type="button"
                              onClick={() => void handleRevokeInvite(inv.id)}
                              aria-label={`Revoke invitation ${inv.codeHint}`}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-0.5 text-[10px] font-bold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={11} />
                              <span>Revoke</span>
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
            >
              Close
            </button>
            {workspace.isLeader && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export function ProjectDetailsModal({
  open,
  workspace,
  onClose,
}: {
  open: boolean;
  workspace: SelectedTeamWorkspace;
  onClose: () => void;
}) {
  if (!open) return null;
  const proj = workspace.linkedProject;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Project details"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
          <h2 className="text-base font-extrabold text-[#202B2F]">
            Associated Research Project
          </h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div>
            <p className="text-xs font-bold uppercase text-[#536166]">Title</p>
            <p className="font-extrabold text-[#202B2F]">
              {proj?.title || workspace.team.projectTitle}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-bold uppercase text-[#536166]">
                Domain
              </p>
              <p className="font-semibold text-[#087F83]">
                {proj?.domain || workspace.team.researchDomain}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-[#536166]">
                Started On
              </p>
              <p className="font-semibold text-[#202B2F]">
                {formatTeamDate(workspace.team.startDate)}
              </p>
            </div>
          </div>
          {(proj?.summary || workspace.team.description) && (
            <div>
              <p className="text-xs font-bold uppercase text-[#536166]">
                Overview
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#536166]">
                {proj?.summary || workspace.team.description}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2 border-t border-[#EDF2F0] pt-4">
          <Link
            href="/student/projects"
            className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white"
          >
            Open My Projects
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function QuickActionModals({
  action,
  workspace,
  onClose,
  onUpdated,
}: {
  action: "task" | "document" | "meeting" | "announcement" | null;
  workspace: SelectedTeamWorkspace | null;
  onClose: () => void;
  onUpdated: (workspace: SelectedTeamWorkspace) => void;
}) {
  // Task state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("Medium");
  const [taskDueDate, setTaskDueDate] = useState("");

  // Document state
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] =
    useState<DocumentCategory>("Project Reports");
  const [docFile, setDocFile] = useState<File | null>(null);

  // Meeting state
  const [meetTitle, setMeetTitle] = useState("");
  const [meetAgenda, setMeetAgenda] = useState("");
  const [meetDate, setMeetDate] = useState("");
  const [meetStart, setMeetStart] = useState("16:00");
  const [meetEnd, setMeetEnd] = useState("17:00");
  const [meetMode, setMeetMode] = useState<MeetingMode>("Online");
  const [meetLink, setMeetLink] = useState("");
  const [meetLocation, setMeetLocation] = useState("");

  // Announcement state
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annPriority, setAnnPriority] = useState<"Normal" | "Important">(
    "Normal"
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!action || !workspace) return null;

  async function submitTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!workspace) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/student/teams/${workspace.team.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskTitle,
          description: taskDesc,
          assignedToMemberId: taskAssignee || null,
          priority: taskPriority,
          dueDate: taskDueDate || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to create task.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      onClose();
    } catch {
      setError("Network error while creating task.");
    } finally {
      setSaving(false);
    }
  }

  async function submitDocument(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!workspace || !docFile) return;
    setError(null);
    setSaving(true);
    try {
      const form = new FormData();
      form.append("file", docFile);
      form.append("title", docTitle || docFile.name);
      form.append("category", docCategory);
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/documents`,
        { method: "POST", body: form }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to upload document.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
      setDocTitle("");
      setDocFile(null);
      onClose();
    } catch {
      setError("Network error while uploading document.");
    } finally {
      setSaving(false);
    }
  }

  async function submitMeeting(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!workspace) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/meetings`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: meetTitle,
            agenda: meetAgenda,
            date: meetDate,
            startTime: meetStart,
            endTime: meetEnd,
            mode: meetMode,
            meetingLink: meetMode === "Online" ? meetLink : null,
            location: meetMode === "Offline" ? meetLocation : "Online",
            participants: workspace.members.map((m) => m.fullName),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to schedule meeting.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
      setMeetTitle("");
      setMeetAgenda("");
      setMeetLink("");
      onClose();
    } catch {
      setError("Network error while scheduling meeting.");
    } finally {
      setSaving(false);
    }
  }

  async function submitAnnouncement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!workspace) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/announcements`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: annTitle,
            message: annMessage,
            priority: annPriority,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to post announcement.");
        return;
      }
      onUpdated(json.workspace as SelectedTeamWorkspace);
      setAnnTitle("");
      setAnnMessage("");
      onClose();
    } catch {
      setError("Network error while posting announcement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
          <h2 className="text-base font-extrabold text-[#202B2F]">
            {action === "task" && "Create Team Task"}
            {action === "document" && "Upload Shared Document"}
            {action === "meeting" && "Schedule Team Meeting"}
            {action === "announcement" && "Post Team Announcement"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {action === "task" && (
          <form onSubmit={submitTask} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Task Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g., Prepare Literature Review Summary"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Description
              </label>
              <textarea
                rows={3}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Assign To
                </label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="">Unassigned</option>
                  {workspace.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Priority
                </label>
                <select
                  value={taskPriority}
                  onChange={(e) =>
                    setTaskPriority(e.target.value as TaskPriority)
                  }
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-2 text-xs"
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Due Date
                </label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white"
              >
                {saving ? "Creating..." : "Create Task"}
              </button>
            </div>
          </form>
        )}

        {action === "document" && (
          <form onSubmit={submitDocument} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Document Title
              </label>
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="e.g., Literature Review Draft"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Category
              </label>
              <select
                value={docCategory}
                onChange={(e) =>
                  setDocCategory(e.target.value as DocumentCategory)
                }
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm"
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                File (PDF, DOCX, XLSX, CSV, JPG, PNG • Max 10 MB) *
              </label>
              <input
                type="file"
                required
                accept=".pdf,.docx,.xlsx,.csv,.jpg,.jpeg,.png"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-xs"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !docFile}
                className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "Uploading..." : "Upload Document"}
              </button>
            </div>
          </form>
        )}

        {action === "meeting" && (
          <form onSubmit={submitMeeting} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Meeting Title *
              </label>
              <input
                type="text"
                required
                value={meetTitle}
                onChange={(e) => setMeetTitle(e.target.value)}
                placeholder="e.g., Project Progress Review"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Agenda</label>
              <input
                type="text"
                value={meetAgenda}
                onChange={(e) => setMeetAgenda(e.target.value)}
                placeholder="Discussion topics"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={meetDate}
                  onChange={(e) => setMeetDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Start *
                </label>
                <input
                  type="time"
                  required
                  value={meetStart}
                  onChange={(e) => setMeetStart(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  End *
                </label>
                <input
                  type="time"
                  required
                  value={meetEnd}
                  onChange={(e) => setMeetEnd(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Mode</label>
                <select
                  value={meetMode}
                  onChange={(e) => setMeetMode(e.target.value as MeetingMode)}
                  className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-xs"
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {meetMode === "Online" ? "Meeting Link (https://) *" : "Location *"}
                </label>
                {meetMode === "Online" ? (
                  <input
                    type="url"
                    required
                    value={meetLink}
                    onChange={(e) => setMeetLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-xs"
                  />
                ) : (
                  <input
                    type="text"
                    required
                    value={meetLocation}
                    onChange={(e) => setMeetLocation(e.target.value)}
                    placeholder="Research Lab 204"
                    className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-xs"
                  />
                )}
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white"
              >
                {saving ? "Scheduling..." : "Schedule Meeting"}
              </button>
            </div>
          </form>
        )}

        {action === "announcement" && (
          <form onSubmit={submitAnnouncement} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Announcement Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g., Milestone Deadline Reminder"
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Priority
              </label>
              <select
                value={annPriority}
                onChange={(e) =>
                  setAnnPriority(
                    e.target.value === "Important" ? "Important" : "Normal"
                  )
                }
                className="w-full rounded-xl border border-[#DCE5E2] bg-white px-3 py-2 text-sm"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Message *
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="Write an announcement for your team..."
                className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white"
              >
                {saving ? "Posting..." : "Post Announcement"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
