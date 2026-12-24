"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Loader2, Plus, Send, Upload, Users, XCircle } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate } from "@/lib/researcher-ui-utils";
import type {
  CollaborationInvitationItem,
  ResearcherCollaborationTeam,
  ResearcherDirectoryItem,
  ResearcherProjectSummary,
} from "@/lib/researcher-types";

export default function ResearcherCollaborationsClient() {
  const [teams, setTeams] = useState<ResearcherCollaborationTeam[]>([]);
  const [invitations, setInvitations] = useState<CollaborationInvitationItem[]>([]);
  const [directory, setDirectory] = useState<ResearcherDirectoryItem[]>([]);
  const [projects, setProjects] = useState<ResearcherProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [teamName, setTeamName] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [inviteTeamId, setInviteTeamId] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [colRes, projRes] = await Promise.all([
        fetch(`/api/researcher/collaborations?search=${encodeURIComponent(search)}`, { cache: "no-store" }),
        fetch("/api/researcher/projects", { cache: "no-store" }),
      ]);
      const colData = await colRes.json();
      const projData = await projRes.json();
      if (colRes.ok && colData.success) {
        setTeams(colData.teams ?? []);
        setInvitations(colData.invitations ?? []);
        setDirectory(colData.directory ?? []);
        if (!inviteTeamId && colData.teams?.[0]?.id) setInviteTeamId(colData.teams[0].id);
      }
      if (projRes.ok && projData.success) {
        setProjects(projData.items ?? []);
        if (!selectedProjectId && projData.items?.[0]?.id) setSelectedProjectId(projData.items[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [search, inviteTeamId, selectedProjectId]);

  useEffect(() => {
    const t = setTimeout(loadAll, 200);
    return () => clearTimeout(t);
  }, [loadAll]);

  async function createTeam(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/researcher/collaborations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_team", name: teamName, projectId: selectedProjectId }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) {
      setTeamName("");
      loadAll();
    }
  }

  async function sendInvite(toUserId: string) {
    if (!inviteTeamId) {
      setFeedback({ type: "error", message: "Create or select a team first." });
      return;
    }
    const res = await fetch("/api/researcher/collaborations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "invite", teamId: inviteTeamId, toUserId }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) loadAll();
  }

  async function respondInvitation(id: string, decision: "accept" | "reject") {
    const res = await fetch(`/api/researcher/collaborations/invitations/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) loadAll();
  }

  async function shareDoc(teamId: string, file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "collaboration_doc");
    fd.append("visibility", "shared");
    fd.append("teamId", teamId);
    const upRes = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
    const upData = await upRes.json();
    if (!upRes.ok || !upData.success) {
      setFeedback({ type: "error", message: upData.message || "Upload failed." });
      return;
    }
    const res = await fetch("/api/researcher/collaborations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "share_document", teamId, file: upData.file }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) loadAll();
  }

  return (
    <>
      <ResearcherTopHeader
        title="Research Collaborations"
        subtitle="Create teams, invite fellow researchers, track contributions, and share documents."
      />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            <span className="flex items-center gap-2">{feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">Dismiss</button>
          </div>
        )}

        {/* Create Team */}
        <form onSubmit={createTeam} className="grid grid-cols-1 gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm md:grid-cols-3">
          <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="New Research Team Name" className="h-10 rounded-xl border border-[#DCE5E2] px-3.5 text-sm outline-none focus:border-[#087F83]" />
          <select required value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm outline-none focus:border-[#087F83]">
            {projects.length === 0 && <option value="">Create a project first</option>}
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <button type="submit" disabled={!selectedProjectId} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] hover:bg-[#F1B645] disabled:opacity-50">
            <Plus size={16} /> Create Research Team
          </button>
        </form>

        {/* Pending Invitations */}
        {invitations.length > 0 && (
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#202B2F]">Collaboration Invitations &amp; Requests</h2>
            <ul className="mt-3 space-y-2.5">
              {invitations.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8F6F0] px-4 py-3 text-xs">
                  <div>
                    <p className="font-bold text-[#202B2F]">{inv.teamName} — {inv.projectTitle}</p>
                    <p className="text-[#536166]">From {inv.fromUserName} to {inv.toUserName} · {inv.status}</p>
                  </div>
                  {inv.status === "pending" && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => respondInvitation(inv.id, "accept")} className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1.5 font-bold text-white">
                        <CheckCircle2 size={13} /> Accept
                      </button>
                      <button type="button" onClick={() => respondInvitation(inv.id, "reject")} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-bold text-red-700">
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Teams */}
          <section className="space-y-4 lg:col-span-7">
            <h2 className="text-base font-bold text-[#202B2F]">My Collaboration Teams ({teams.length})</h2>
            {loading ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-12 text-sm text-[#536166]"><Loader2 size={17} className="animate-spin text-[#087F83]" /> Loading teams...</div>
            ) : teams.length === 0 ? (
              <div className="rounded-2xl border border-[#DCE5E2] bg-white p-12 text-center text-sm text-[#536166]"><Users size={26} className="mx-auto text-[#087F83]" /><p className="mt-2 font-semibold">No collaboration teams yet.</p></div>
            ) : teams.map((team) => (
              <article key={team.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#202B2F]">{team.name}</h3>
                    <p className="text-xs text-[#087F83] font-semibold">{team.projectTitle} · {team.domain}</p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#087F83] px-3 py-1.5 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]">
                    <Upload size={13} /> Share Doc
                    <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void shareDoc(team.id, f); e.target.value = ""; }} />
                  </label>
                </div>

                <ul className="mt-4 space-y-2">
                  {team.members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between rounded-xl bg-[#F8F6F0] px-3 py-2 text-xs">
                      <div>
                        <p className="font-bold text-[#202B2F]">{m.fullName} <span className="font-normal text-[#536166]">({m.role})</span></p>
                        <p className="text-[#536166]">{m.responsibility}</p>
                      </div>
                      <span className="font-semibold text-[#087F83]">{m.contributionsCount} contrib.</span>
                    </li>
                  ))}
                </ul>

                {team.sharedDocuments.length > 0 && (
                  <div className="mt-3 border-t border-[#EDF2F0] pt-3">
                    <p className="mb-1.5 text-xs font-bold text-[#536166]">Shared Documents</p>
                    <div className="flex flex-wrap gap-2">
                      {team.sharedDocuments.map((d) => (
                        <a key={d.fileId} href={`/api/researcher/files/${d.fileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#E4EFEC] px-2.5 py-1 text-xs font-semibold text-[#087F83]">
                          <Download size={12} /> {d.fileName}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {team.activities.length > 0 && (
                  <p className="mt-3 text-[11px] text-[#7A8A90]">
                    Latest activity: {team.activities[0].description} ({formatShortDate(team.activities[0].createdAt)})
                  </p>
                )}
              </article>
            ))}
          </section>

          {/* Researcher Directory */}
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm lg:col-span-5 h-fit">
            <h2 className="text-base font-bold text-[#202B2F]">Search &amp; Invite Researchers</h2>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, institution..." className="mt-3 h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 px-3.5 text-sm outline-none focus:border-[#087F83]" />
            {teams.length > 0 && (
              <select value={inviteTeamId} onChange={(e) => setInviteTeamId(e.target.value)} className="mt-2.5 h-9 w-full rounded-xl border border-[#DCE5E2] bg-white px-3 text-xs font-semibold outline-none">
                {teams.map((t) => <option key={t.id} value={t.id}>Invite to: {t.name}</option>)}
              </select>
            )}
            <ul className="mt-4 space-y-2.5">
              {directory.length === 0 ? (
                <li className="py-6 text-center text-xs text-[#536166]">No other researchers found.</li>
              ) : directory.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#EDF2F0] p-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#202B2F]">{u.fullName}</p>
                    <p className="truncate text-[#536166]">{u.institution || u.email}</p>
                  </div>
                  <button type="button" onClick={() => sendInvite(u.id)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1.5 font-bold text-white hover:bg-[#06676A]">
                    <Send size={12} /> Invite
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}
