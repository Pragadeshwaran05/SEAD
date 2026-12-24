"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Send, Upload } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate, getResearcherStatusBadgeClass } from "@/lib/researcher-ui-utils";
import type { ResearcherSubmissionItem } from "@/lib/researcher-types";

export default function ResearcherSubmissionsClient() {
  const [items, setItems] = useState<ResearcherSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/researcher/submissions", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/researcher/submissions", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => { if (active && data.success) setItems(data.items ?? []); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function handleResubmit(subId: string, file?: File) {
    setBusyId(subId);
    setFeedback(null);
    let uploadedFile = null;
    if (file) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", "paper_pdf");
      const up = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
      const upData = await up.json();
      if (!up.ok || !upData.success) {
        setFeedback({ type: "error", message: upData.message || "PDF upload failed." });
        setBusyId(null);
        return;
      }
      uploadedFile = upData.file;
    }

    const res = await fetch(`/api/researcher/submissions/${subId}/resubmit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes, file: uploadedFile }),
    });
    const data = await res.json();
    setBusyId(null);
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) {
      setNotes("");
      loadAll();
    }
  }

  return (
    <>
      <ResearcherTopHeader title="Research Submissions" subtitle="Track end-to-end review status, revision history, and resubmissions." />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            <span className="flex items-center gap-2">{feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">Dismiss</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading submissions...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE5E2] bg-white py-16 text-center"><Send size={28} className="mx-auto text-[#087F83]" /><p className="mt-2 font-bold">No submissions yet</p><p className="mt-1 text-xs text-[#536166]">Prepare a paper under Research Paper Management and click Submit.</p></div>
        ) : (
          <div className="space-y-4">
            {items.map((sub) => {
              const needsRevision = sub.status.toLowerCase().includes("revision");
              return (
                <article key={sub.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#F8F6F0] px-2 py-0.5 font-mono text-xs text-[#536166]">{sub.referenceId}</span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getResearcherStatusBadgeClass(sub.status)}`}>{sub.status}</span>
                      </div>
                      <h2 className="mt-2 text-base font-extrabold text-[#202B2F]">{sub.paperTitle}</h2>
                      <p className="mt-0.5 text-xs text-[#536166]">
                        {sub.domain} · Submitted {formatShortDate(sub.submittedAt)} · Updated {formatShortDate(sub.updatedAt)}
                        {sub.assignedReviewerName ? ` · Reviewer: ${sub.assignedReviewerName}` : ""}
                      </p>
                    </div>
                  </div>

                  {sub.history.length > 0 && (
                    <ol className="mt-4 space-y-2 border-l-2 border-[#E4EFEC] pl-4 text-xs">
                      {sub.history.map((h, i) => (
                        <li key={`${h.timestamp}-${i}`}>
                          <span className="font-bold text-[#202B2F]">{h.status}</span> — {h.note}{" "}
                          <span className="text-[#7A8A90]">({formatShortDate(h.timestamp)})</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  {needsRevision && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#FDF3DC]/60 p-3">
                      <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Summary of revisions..." className="h-9 flex-1 rounded-lg border border-[#E5A52E]/50 bg-white px-3 text-xs outline-none" />
                      <label className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-[#087F83] px-3 text-xs font-bold text-white">
                        <Upload size={13} /> Resubmit w/ PDF
                        <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleResubmit(sub.id, f); }} />
                      </label>
                      <button type="button" disabled={busyId === sub.id} onClick={() => handleResubmit(sub.id)} className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#E5A52E] px-3 text-xs font-bold text-[#202B2F]">
                        <RotateCcw size={13} /> Resubmit
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
