"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, Plus, Search } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminPaperRecord } from "@/lib/admin-types";

const PAPER_STATUSES = [
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under Review" },
  { value: "revision_requested", label: "Revision Requested" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
];

export default function AdminPapersClient({
  initialQuery = "",
  initialStatus = "all",
}: {
  initialQuery?: string;
  initialStatus?: string;
}) {
  const [items, setItems] = useState<AdminPaperRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [domain, setDomain] = useState("");
  const [journal, setJournal] = useState("");
  const [status, setStatus] = useState("submitted");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/papers?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) setItems(data.items ?? []);
    } catch {
      setFeedback({ type: "error", message: "Unable to load papers." });
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadItems, 180);
    return () => clearTimeout(t);
  }, [loadItems]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !authors.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          authors: authors.trim(),
          domain: domain.trim() || "General Research",
          journal: journal.trim(),
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Failed to record paper." });
        return;
      }
      setTitle("");
      setAuthors("");
      setDomain("");
      setJournal("");
      setShowForm(false);
      setFeedback({ type: "success", message: "Research paper recorded." });
      loadItems();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusUpdate(id: string, nextStatus: string) {
    try {
      const res = await fetch("/api/admin/papers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (res.ok) {
        setFeedback({ type: "success", message: "Paper status updated." });
        loadItems();
      }
    } catch {
      setFeedback({ type: "error", message: "Unable to update paper." });
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Research Paper Management"
        subtitle="Review manuscripts, monitor publication outcomes, and track research papers."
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

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search papers or authors..." className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83] focus:bg-white" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm outline-none focus:border-[#087F83]">
              <option value="all">All Statuses</option>
              {PAPER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] hover:bg-[#F1B645]">
            <Plus size={16} /> Add Paper
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Paper Title *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input required value={authors} onChange={(e) => setAuthors(e.target.value)} placeholder="Authors *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input value={journal} onChange={(e) => setJournal(e.target.value)} placeholder="Journal / Conference" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]">
              {PAPER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-5">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={submitting} className="rounded-xl bg-[#087F83] px-5 py-2 text-sm font-bold text-white hover:bg-[#06676A]">
                {submitting ? "Saving..." : "Record Paper"}
              </button>
            </div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading papers...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FileText size={28} className="text-[#087F83]" />
              <p className="mt-3 text-base font-bold">No research papers recorded yet</p>
              <p className="mt-1 text-xs text-[#536166]">Add a paper record above to track submissions and publications.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="bg-[#F8F6F0] text-xs font-bold uppercase tracking-wide text-[#536166]">
                  <tr>
                    <th className="px-5 py-3">Paper Title</th>
                    <th className="px-4 py-3">Authors</th>
                    <th className="px-4 py-3">Domain</th>
                    <th className="px-4 py-3">Journal</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0]">
                  {items.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8F6F0]/60">
                      <td className="px-5 py-3.5 font-bold text-[#202B2F]">{p.title}</td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">{p.authors}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#087F83]">{p.domain}</td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">{p.journal || "—"}</td>
                      <td className="px-5 py-3.5 text-right">
                        <select value={p.status} onChange={(e) => handleStatusUpdate(p.id, e.target.value)} className="rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-semibold outline-none focus:border-[#087F83]">
                          {PAPER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
