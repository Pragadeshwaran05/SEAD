"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { AdminSubmissionDetail, ApprovalItemSource } from "@/lib/admin-types";

type DecisionAction = "approve" | "reject" | "request_revision";

export default function AdminSubmissionDetailClient({
  id,
  source,
}: {
  id: string;
  source?: ApprovalItemSource;
}) {
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState("");
  const [pendingAction, setPendingAction] = useState<DecisionAction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = source ? `?source=${encodeURIComponent(source)}` : "";
      const res = await fetch(`/api/admin/submissions/${id}${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success || !data.detail) {
        setError(data.message || "Submission not found.");
        return;
      }
      setDetail(data.detail as AdminSubmissionDetail);
    } catch {
      setError("Network error while loading submission.");
    } finally {
      setLoading(false);
    }
  }, [id, source]);

  useEffect(() => {
    let active = true;
    const qs = source ? `?source=${encodeURIComponent(source)}` : "";
    fetch(`/api/admin/submissions/${id}${qs}`, { cache: "no-store" })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.success || !data.detail) {
          setError(data.message || "Submission not found.");
          return;
        }
        setDetail(data.detail as AdminSubmissionDetail);
      })
      .catch(() => {
        if (active) setError("Network error while loading submission.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, source]);

  async function executeDecision() {
    if (!detail || !pendingAction) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/submissions/${detail.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: detail.source,
          decision: pendingAction,
          comments: comments.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Decision failed." });
        return;
      }
      setFeedback({ type: "success", message: data.message || "Decision saved." });
      setComments("");
      setPendingAction(null);
      loadDetail();
    } catch {
      setFeedback({ type: "error", message: "Network error while saving decision." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Submission Review"
        subtitle="Inspect full submission details and record an administrative decision."
      />
      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/admin/submissions"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#087F83] hover:text-[#06676A]"
        >
          <ArrowLeft size={16} /> Back to Submissions
        </Link>

        {feedback && (
          <div className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            <span>{feedback.message}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-20 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading submission details...
          </div>
        ) : error || !detail ? (
          <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">
            <AlertCircle size={28} className="mx-auto text-red-600" />
            <p className="mt-3 text-base font-bold text-[#202B2F]">{error || "Not found"}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Main details */}
            <div className="space-y-5 lg:col-span-8">
              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#E4EFEC] px-3 py-0.5 text-xs font-bold text-[#087F83]">
                    {detail.sourceLabel}
                  </span>
                  {detail.referenceId && (
                    <span className="rounded bg-[#F8F6F0] px-2.5 py-0.5 font-mono text-xs text-[#536166]">
                      {detail.referenceId}
                    </span>
                  )}
                  <span className="rounded-full border border-[#E5A52E]/50 bg-[#FDF3DC] px-2.5 py-0.5 text-xs font-bold uppercase text-[#9A6810]">
                    {detail.status.replace(/_/g, " ")}
                  </span>
                </div>

                <h2 className="mt-3 text-2xl font-extrabold text-[#202B2F]">
                  {detail.title}
                </h2>
                <p className="mt-2 text-sm text-[#536166]">
                  <strong>Domain:</strong> {detail.domain}
                  {detail.submitterName && <> · <strong>Submitted by:</strong> {detail.submitterName}</>}
                  {detail.institution && <> · <strong>Institution:</strong> {detail.institution}</>}
                </p>

                {detail.abstract && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#087F83]">Abstract</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#202B2F]">{detail.abstract}</p>
                  </div>
                )}

                {detail.problemStatement && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#087F83]">Problem Statement</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#202B2F] whitespace-pre-line">{detail.problemStatement}</p>
                  </div>
                )}

                {detail.proposedSolution && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#087F83]">Proposed Solution</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#202B2F] whitespace-pre-line">{detail.proposedSolution}</p>
                  </div>
                )}

                {detail.expectedImpact && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#087F83]">Expected Impact</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#202B2F] whitespace-pre-line">{detail.expectedImpact}</p>
                  </div>
                )}

                {Object.keys(detail.researchInformation).length > 0 && (
                  <div className="mt-6 space-y-4 border-t border-[#EDF2F0] pt-5">
                    <h3 className="text-sm font-bold text-[#202B2F]">Research Information</h3>
                    {Object.entries(detail.researchInformation).map(([key, value]) => (
                      <div key={key}>
                        <p className="text-xs font-bold capitalize text-[#536166]">
                          {key.replace(/([A-Z])/g, " $1")}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-[#202B2F] whitespace-pre-line">{value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Uploaded Documents */}
              {detail.documents.length > 0 && (
                <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                  <h3 className="text-base font-bold text-[#202B2F]">Attached Documents</h3>
                  <ul className="mt-3 space-y-2.5">
                    {detail.documents.map((doc) => (
                      <li key={doc.fileId} className="flex items-center justify-between gap-3 rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/70 p-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText size={18} className="shrink-0 text-[#087F83]" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#202B2F]">{doc.fileName}</p>
                            <p className="text-xs text-[#536166]">
                              {doc.category} · {(doc.fileSize / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                        <a
                          href={`/api/admin/submissions/${detail.id}/files/${doc.fileId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#087F83] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#06676A]"
                        >
                          <Download size={13} /> View File
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* Admin Decision Panel */}
            <aside className="space-y-5 lg:col-span-4">
              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#202B2F]">Admin Review Actions</h3>
                <p className="mt-1 text-xs text-[#536166]">
                  All decisions are permanently recorded in MongoDB audit logs and notify the submitter.
                </p>

                <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                  Review Comments (Optional)
                </label>
                <textarea
                  rows={4}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Provide feedback, revision requests, or approval notes..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] p-3 text-sm outline-none focus:border-[#087F83]"
                />

                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingAction("approve")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F83] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
                  >
                    <CheckCircle2 size={17} /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingAction("request_revision")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E5A52E] px-4 py-2.5 text-sm font-bold text-[#202B2F] transition hover:bg-[#F1B645]"
                  >
                    <RotateCcw size={17} /> Request Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingAction("reject")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100"
                  >
                    <XCircle size={17} /> Reject
                  </button>
                </div>
              </section>

              {/* Decision History */}
              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#202B2F]">Decision History</h3>
                {detail.decisionHistory.length === 0 ? (
                  <p className="mt-3 text-xs text-[#536166]">
                    No administrative decisions have been recorded yet.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {detail.decisionHistory.map((h, i) => (
                      <li key={`${h.decidedAt}-${i}`} className="rounded-xl bg-[#F8F6F0] p-3 text-xs">
                        <p className="font-bold capitalize text-[#202B2F]">
                          {h.decision.replace("_", " ")} · {h.adminName}
                        </p>
                        {h.comments && <p className="mt-1 text-[#536166]">{h.comments}</p>}
                        <p className="mt-1 text-[11px] text-[#7A8A90]">
                          {new Date(h.decidedAt).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </aside>
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction === "approve"
            ? "Confirm Approval"
            : pendingAction === "reject"
            ? "Confirm Rejection"
            : "Request Revision"
        }
        description={
          pendingAction === "approve"
            ? `Approve "${detail?.title ?? "this submission"}"? This decision will be saved to MongoDB and notify the submitter.`
            : pendingAction === "reject"
            ? `Reject "${detail?.title ?? "this submission"}"? This decision will be saved to MongoDB and notify the submitter.`
            : `Send "${detail?.title ?? "this submission"}" back for revision with your comments?`
        }
        confirmLabel={
          pendingAction === "approve"
            ? "Confirm Approve"
            : pendingAction === "reject"
            ? "Confirm Reject"
            : "Send Revision Request"
        }
        variant={
          pendingAction === "reject"
            ? "danger"
            : pendingAction === "request_revision"
            ? "warning"
            : "primary"
        }
        loading={submitting}
        onConfirm={executeDecision}
        onCancel={() => setPendingAction(null)}
      />
    </>
  );
}
