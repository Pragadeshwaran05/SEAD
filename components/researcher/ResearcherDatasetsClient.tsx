"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Database, Download, Globe, Loader2, Lock, Plus, Upload } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatFileSize } from "@/lib/researcher-ui-utils";
import type { FileAttachmentMeta, ResearcherDatasetItem, ResearcherProjectSummary } from "@/lib/researcher-types";

export default function ResearcherDatasetsClient() {
  const [items, setItems] = useState<ResearcherDatasetItem[]>([]);
  const [projects, setProjects] = useState<ResearcherProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Tabular / CSV");
  const [keywords, setKeywords] = useState("");
  const [metadataNotes, setMetadataNotes] = useState("");
  const [projectId, setProjectId] = useState("");
  const [visibility, setVisibility] = useState<"restricted" | "public">("restricted");
  const [fileMeta, setFileMeta] = useState<FileAttachmentMeta | null>(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dsRes, prRes] = await Promise.all([
        fetch("/api/researcher/datasets", { cache: "no-store" }),
        fetch("/api/researcher/projects", { cache: "no-store" }),
      ]);
      const dsData = await dsRes.json();
      const prData = await prRes.json();
      if (dsRes.ok && dsData.success) setItems(dsData.items ?? []);
      if (prRes.ok && prData.success) setProjects(prData.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/researcher/datasets", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/researcher/projects", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([dsData, prData]) => {
        if (!active) return;
        if (dsData?.success) setItems(dsData.items ?? []);
        if (prData?.success) setProjects(prData.items ?? []);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "dataset");
    fd.append("visibility", visibility === "public" ? "public" : "private");
    const res = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
    const data = await res.json();
    setUploading(false);
    e.target.value = "";
    if (!res.ok || !data.success) {
      setFeedback({ type: "error", message: data.message || "Dataset upload failed." });
      return;
    }
    setFileMeta(data.file as FileAttachmentMeta);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/researcher/datasets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, category, keywords, metadataNotes, projectId: projectId || null, visibility, file: fileMeta }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) {
      setTitle(""); setDescription(""); setKeywords(""); setMetadataNotes(""); setFileMeta(null); setShowForm(false);
      loadAll();
    }
  }

  async function toggleVisibility(ds: ResearcherDatasetItem) {
    const nextVis = ds.visibility === "public" ? "restricted" : "public";
    const res = await fetch(`/api/researcher/datasets/${ds.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility: nextVis }),
    });
    if (res.ok) loadAll();
  }

  return (
    <>
      <ResearcherTopHeader title="Dataset Management" subtitle="Upload, version, document, and control access permissions for research datasets." />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            <span className="flex items-center gap-2">{feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">Dismiss</button>
          </div>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-[#202B2F]">Datasets ({items.length})</p>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F]">
            <Plus size={16} /> Upload Dataset
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm sm:grid-cols-2">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dataset Title *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm">
              {["Tabular / CSV", "JSON / Text", "Time Series", "Images / Archive", "Experimental Measurements"].map((c) => <option key={c}>{c}</option>)}
            </select>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" rows={2} className="rounded-xl border border-[#DCE5E2] p-3 text-sm sm:col-span-2" />
            <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Keywords (comma separated)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm">
              <option value="">Link to Project (Optional)</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <input value={metadataNotes} onChange={(e) => setMetadataNotes(e.target.value)} placeholder="Metadata / Schema notes" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <select value={visibility} onChange={(e) => setVisibility(e.target.value as "public" | "restricted")} className="rounded-xl border border-[#DCE5E2] px-3 py-2.5 text-sm">
              <option value="restricted">Restricted Access (Authorized Only)</option>
              <option value="public">Public Access (Verified Researchers)</option>
            </select>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#B9DAD5] bg-[#F8F6F0]/60 p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#087F83]">
                <Upload size={16} /> {uploading ? "Uploading..." : fileMeta ? `Attached: ${fileMeta.fileName}` : "Upload Dataset (CSV/JSON/XLSX/ZIP, max 16 MB)"}
                <input type="file" accept=".csv,.json,.xlsx,.xls,.zip,.tsv,.txt,.parquet" className="hidden" onChange={(e) => void handleUpload(e)} />
              </label>
              <button type="submit" className="rounded-xl bg-[#087F83] px-5 py-2 text-xs font-bold text-white hover:bg-[#06676A]">Save Dataset</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading datasets...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE5E2] bg-white py-16 text-center"><Database size={28} className="mx-auto text-[#087F83]" /><p className="mt-2 font-bold">No datasets uploaded yet</p></div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {items.map((ds) => (
              <article key={ds.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">{ds.category}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ds.visibility === "public" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[#E5A52E]/50 bg-[#FDF3DC] text-[#9A6810]"}`}>
                    {ds.visibility === "public" ? <Globe size={11} /> : <Lock size={11} />}
                    {ds.visibility}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-extrabold text-[#202B2F]">{ds.title}</h2>
                <p className="mt-1 text-xs text-[#536166]">{ds.description || "No description."}</p>
                {ds.projectTitle && <p className="mt-1 text-xs text-[#087F83]">Project: {ds.projectTitle}</p>}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-3">
                  <span className="text-[11px] text-[#7A8A90]">v{ds.currentVersion} · By {ds.ownerName}</span>
                  <div className="flex gap-2">
                    {ds.isOwner && (
                      <button type="button" onClick={() => toggleVisibility(ds)} className="rounded-lg border border-[#DCE5E2] px-2.5 py-1 text-[11px] font-semibold text-[#202B2F]">
                        Make {ds.visibility === "public" ? "Restricted" : "Public"}
                      </button>
                    )}
                    {ds.latestFile && (
                      <a href={`/api/researcher/files/${ds.latestFile.fileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1 text-[11px] font-bold text-white">
                        <Download size={12} /> {formatFileSize(ds.latestFile.fileSize)}
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
