"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import {
  formatShortDate,
  getResearcherStatusBadgeClass,
} from "@/lib/researcher-ui-utils";
import type {
  FileAttachmentMeta,
  ResearcherProjectSummary,
} from "@/lib/researcher-types";

export default function ResearcherProjectsClient({
  domains,
  initialStatus = "all",
}: {
  domains: string[];
  initialStatus?: string;
}) {
  const [items, setItems] = useState<ResearcherProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [domainFilter, setDomainFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [researchProblem, setResearchProblem] = useState("");
  const [objectives, setObjectives] = useState("");
  const [domain, setDomain] = useState(domains[0] ?? "Artificial Intelligence");
  const [keywords, setKeywords] = useState("");
  const [methodology, setMethodology] = useState("");
  const [expectedOutcomes, setExpectedOutcomes] = useState("");
  const [startDate, setStartDate] = useState("");
  const [expectedCompletionDate, setExpectedCompletionDate] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<FileAttachmentMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (domainFilter !== "all") params.set("domain", domainFilter);
      const res = await fetch(`/api/researcher/projects?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, domainFilter]);

  useEffect(() => {
    const t = setTimeout(loadProjects, 180);
    return () => clearTimeout(t);
  }, [loadProjects]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (modalOpen) {
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
  }, [modalOpen]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "project_doc");
      const res = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "File upload failed." });
        return;
      }
      setUploadedDocs((prev) => [...prev, data.file as FileAttachmentMeta]);
    } catch {
      setFeedback({ type: "error", message: "Network error uploading document." });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function submitProject(targetStatus: "Draft" | "Active") {
    setFeedback(null);
    if (title.trim().length < 3 || description.trim().length < 10) {
      setFeedback({ type: "error", message: "Enter a valid title and description (min 10 characters)." });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/researcher/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          researchProblem,
          objectives,
          domain,
          keywords,
          methodology,
          expectedOutcomes,
          startDate: startDate || null,
          expectedCompletionDate: expectedCompletionDate || null,
          status: targetStatus,
          documents: uploadedDocs,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Unable to save project." });
        return;
      }
      setTitle("");
      setDescription("");
      setResearchProblem("");
      setObjectives("");
      setKeywords("");
      setMethodology("");
      setExpectedOutcomes("");
      setStartDate("");
      setExpectedCompletionDate("");
      setUploadedDocs([]);
      setModalOpen(false);
      setFeedback({ type: "success", message: data.message });
      loadProjects();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: string) {
    const res = await fetch(`/api/researcher/projects/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok && data.success) {
      setFeedback({ type: "success", message: "Project archived." });
      loadProjects();
    } else {
      setFeedback({ type: "error", message: data.message || "Unable to archive project." });
    }
  }

  return (
    <>
      <ResearcherTopHeader
        title="My Research Projects"
        subtitle="Create, manage, filter, and track your active and completed research initiatives."
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            <span className="flex items-center gap-2">
              {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {feedback.message}
            </span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">Dismiss</button>
          </div>
        )}

        {/* Prominent Toolbar with Create New Research button */}
        <section className="flex flex-col gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects or keywords..."
                className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83] focus:bg-white"
              />
            </div>
            <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm outline-none focus:border-[#087F83]">
              <option value="all">All Domains</option>
              {domains.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm outline-none focus:border-[#087F83]">
              <option value="all">All Statuses</option>
              {["Draft", "Active", "Ongoing", "Under Review", "Completed", "Archived"].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E5A52E] px-5 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645]"
          >
            <Plus size={17} /> Create New Research
          </button>
        </section>

        {/* Project Cards */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-20 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading projects...
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#DCE5E2] bg-white px-6 py-16 text-center shadow-sm">
            <FolderKanban size={30} className="text-[#087F83]" />
            <h2 className="mt-3 text-lg font-bold text-[#202B2F]">No research projects yet</h2>
            <p className="mt-1 max-w-sm text-xs text-[#536166]">
              Click Create New Research to start a draft or active project linked to your account.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((p) => (
              <article key={p.id} className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm transition hover:border-[#087F83] hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">
                    {p.domain}
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getResearcherStatusBadgeClass(p.status)}`}>
                    {p.status}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#202B2F]">{p.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#536166]">
                  {p.description || "No description provided."}
                </p>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#536166]">Progress</span>
                    <span className="text-[#087F83]">{p.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#E4EFEC]">
                    <div className="h-full rounded-full bg-[#087F83]" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EDF2F0] pt-3 text-xs text-[#536166]">
                  <span>Due: {formatShortDate(p.expectedCompletionDate)}</span>
                  <div className="flex items-center gap-2">
                    {p.isOwner && p.status !== "Archived" && (
                      <button
                        type="button"
                        onClick={() => handleArchive(p.id)}
                        title="Archive project"
                        className="rounded-lg border border-[#DCE5E2] p-1.5 text-[#536166] hover:bg-[#F8F6F0] hover:text-[#202B2F]"
                      >
                        <Archive size={14} />
                      </button>
                    )}
                    <Link
                      href={`/researcher/projects/${p.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#06676A]"
                    >
                      Details <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* Create New Research Modal */}
      <dialog ref={dialogRef} onClose={() => setModalOpen(false)} className="researcher-modal-dialog">
        <div className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#DCE5E2] bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EDF2F0] bg-[#202B2F] px-6 py-4 text-white">
            <div>
              <h2 className="text-base font-bold">Create New Research Project</h2>
              <p className="text-xs text-[#A9BCBF]">Save as Draft or launch as an Active project</p>
            </div>
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-gray-300 hover:bg-white/10">
              <X size={19} />
            </button>
          </div>

          <div className="space-y-4 p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Project Title *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Project Description *</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Research Problem</label>
                <textarea rows={2} value={researchProblem} onChange={(e) => setResearchProblem(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Research Objectives</label>
                <textarea rows={2} value={objectives} onChange={(e) => setObjectives(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Research Domain</label>
                <select value={domain} onChange={(e) => setDomain(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm outline-none focus:border-[#087F83]">
                  {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Keywords (comma separated)</label>
                <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="AI, Healthcare, NLP" className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Research Methodology</label>
                <textarea rows={2} value={methodology} onChange={(e) => setMethodology(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Expected Outcomes</label>
                <textarea rows={2} value={expectedOutcomes} onChange={(e) => setExpectedOutcomes(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Start Date</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Expected Completion Date</label>
                <input type="date" value={expectedCompletionDate} onChange={(e) => setExpectedCompletionDate(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[#B9DAD5] bg-[#F8F6F0]/60 p-4">
              <label className="flex cursor-pointer items-center justify-center gap-2 text-sm font-semibold text-[#087F83]">
                <Upload size={16} />
                <span>{uploading ? "Uploading..." : "Attach Supporting Document (PDF/DOCX/XLSX)"}</span>
                <input type="file" onChange={handleFileUpload} disabled={uploading} className="hidden" />
              </label>
              {uploadedDocs.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-[#202B2F]">
                  {uploadedDocs.map((d) => <li key={d.fileId}>• {d.fileName}</li>)}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EDF2F0] pt-4">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-[#DCE5E2] px-4 py-2.5 text-sm font-semibold">
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitProject("Draft")}
                className="rounded-xl border border-[#087F83] bg-white px-4 py-2.5 text-sm font-bold text-[#087F83] hover:bg-[#E4EFEC] disabled:opacity-60"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitProject("Active")}
                className="rounded-xl bg-[#E5A52E] px-5 py-2.5 text-sm font-bold text-[#202B2F] hover:bg-[#F1B645] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Create Active Project"}
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
