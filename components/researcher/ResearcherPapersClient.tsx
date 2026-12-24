"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileText, Loader2, Plus, Send, Upload } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatFileSize, formatShortDate, getResearcherStatusBadgeClass } from "@/lib/researcher-ui-utils";
import type { FileAttachmentMeta, ResearcherPaperItem, ResearcherProjectSummary } from "@/lib/researcher-types";

export default function ResearcherPapersClient({ domains }: { domains: string[] }) {
  const [papers, setPapers] = useState<ResearcherPaperItem[]>([]);
  const [projects, setProjects] = useState<ResearcherProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [keywords, setKeywords] = useState("");
  const [domain, setDomain] = useState(domains[0] ?? "Artificial Intelligence");
  const [authors, setAuthors] = useState("");
  const [references, setReferences] = useState("");
  const [projectId, setProjectId] = useState("");
  const [pdfMeta, setPdfMeta] = useState<FileAttachmentMeta | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, prRes] = await Promise.all([
        fetch("/api/researcher/papers", { cache: "no-store" }),
        fetch("/api/researcher/projects", { cache: "no-store" }),
      ]);
      const pData = await pRes.json();
      const prData = await prRes.json();
      if (pRes.ok && pData.success) setPapers(pData.items ?? []);
      if (prRes.ok && prData.success) setProjects(prData.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/researcher/papers", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/researcher/projects", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([pData, prData]) => {
        if (!active) return;
        if (pData?.success) setPapers(pData.items ?? []);
        if (prData?.success) setProjects(prData.items ?? []);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>, targetPaperId?: string) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "paper_pdf");
      const res = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "PDF upload failed." });
        return;
      }
      if (targetPaperId) {
        const patch = await fetch(`/api/researcher/papers/${targetPaperId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newVersionFile: data.file }),
        });
        const patchData = await patch.json();
        setFeedback({ type: patch.ok ? "success" : "error", message: patchData.message });
        if (patch.ok) loadAll();
      } else {
        setPdfMeta(data.file as FileAttachmentMeta);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSavePaper(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await fetch("/api/researcher/papers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, abstract, keywords, domain, authors, references, projectId: projectId || null, file: pdfMeta }),
    });
    const data = await res.json();
    setSaving(false);
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) {
      setTitle(""); setAbstract(""); setKeywords(""); setAuthors(""); setReferences(""); setPdfMeta(null); setShowForm(false);
      loadAll();
    }
  }

  async function handleSubmitForReview(paperId: string) {
    const res = await fetch("/api/researcher/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paperId }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) loadAll();
  }

  return (
    <>
      <ResearcherTopHeader title="Research Paper Management" subtitle="Prepare manuscripts, upload PDF versions, and submit for peer review." />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            <span className="flex items-center gap-2">{feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">Dismiss</button>
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-[#202B2F]">My Manuscripts ({papers.length})</p>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] hover:bg-[#F1B645]">
            <Plus size={16} /> Prepare New Paper
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSavePaper} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm sm:grid-cols-2">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Paper Title *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm sm:col-span-2" />
            <textarea required rows={3} value={abstract} onChange={(e) => setAbstract(e.target.value)} placeholder="Abstract (min 15 chars) *" className="rounded-xl border border-[#DCE5E2] p-3 text-sm sm:col-span-2" />
            <input value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder="Authors (comma separated)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Keywords (comma separated)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <select value={domain} onChange={(e) => setDomain(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm">
              {domains.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm">
              <option value="">Link Related Project (Optional)</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <textarea rows={2} value={references} onChange={(e) => setReferences(e.target.value)} placeholder="References" className="rounded-xl border border-[#DCE5E2] p-3 text-sm sm:col-span-2" />
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#B9DAD5] bg-[#F8F6F0]/60 p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#087F83]">
                <Upload size={16} /> {uploading ? "Uploading PDF..." : pdfMeta ? `Attached: ${pdfMeta.fileName}` : "Upload Paper PDF (max 12 MB)"}
                <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => void handlePdfUpload(e)} />
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-xl bg-[#087F83] px-5 py-2 text-xs font-bold text-white hover:bg-[#06676A]">
                  {saving ? "Saving..." : "Save Paper Draft"}
                </button>
              </div>
            </div>
          </form>
        )}

        <section className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading papers...</div>
          ) : papers.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE5E2] bg-white py-16 text-center"><FileText size={28} className="mx-auto text-[#087F83]" /><p className="mt-2 font-bold">No papers saved yet</p></div>
          ) : papers.map((p) => (
            <article key={p.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">{p.domain}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getResearcherStatusBadgeClass(p.status)}`}>{p.status}</span>
                    <span className="text-[11px] text-[#7A8A90]">v{p.currentVersion || 0}</span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-[#202B2F]">{p.title}</h3>
                  <p className="mt-1 text-xs text-[#536166]">By {p.authors}{p.projectTitle ? ` · Project: ${p.projectTitle}` : ""}</p>
                  <p className="mt-1.5 text-xs text-[#536166] line-clamp-2">{p.abstract}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {p.latestFile && (
                    <a href={`/api/researcher/files/${p.latestFile.fileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-[#DCE5E2] px-3 py-2 text-xs font-bold text-[#202B2F] hover:bg-[#F8F6F0]">
                      <Download size={13} /> PDF ({formatFileSize(p.latestFile.fileSize)})
                    </a>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#087F83] px-3 py-2 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]">
                    <Upload size={13} /> Revised PDF
                    <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => void handlePdfUpload(e, p.id)} />
                  </label>
                  {(p.status.toLowerCase() === "draft" || p.status.toLowerCase().includes("revision")) && (
                    <button type="button" onClick={() => handleSubmitForReview(p.id)} className="inline-flex items-center gap-1 rounded-xl bg-[#087F83] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#06676A]">
                      <Send size={13} /> Submit
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#7A8A90]">Last updated {formatShortDate(p.updatedAt)}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
