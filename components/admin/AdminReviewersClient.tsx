"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Plus, UserCheck } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminReviewerRecord } from "@/lib/admin-types";

export default function AdminReviewersClient() {
  const [items, setItems] = useState<AdminReviewerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviewers", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/reviewers", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success) setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/reviewers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          institution: institution.trim(),
          specialization: specialization.trim() || "General Research",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Unable to add reviewer." });
        return;
      }
      setFullName("");
      setEmail("");
      setInstitution("");
      setSpecialization("");
      setShowForm(false);
      setFeedback({ type: "success", message: "Reviewer added successfully." });
      loadItems();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: AdminReviewerRecord["status"]) {
    const res = await fetch("/api/admin/reviewers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setFeedback({ type: "success", message: "Reviewer status updated." });
      loadItems();
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Reviewer Management"
        subtitle="Manage peer reviewers, domain specializations, and review availability."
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

        <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-[#202B2F]">Review Panel ({items.length})</p>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] hover:bg-[#F1B645]">
            <Plus size={16} /> Add Reviewer
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Institution" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Specialization" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={submitting} className="rounded-xl bg-[#087F83] px-5 py-2 text-sm font-bold text-white hover:bg-[#06676A]">
                {submitting ? "Adding..." : "Save Reviewer"}
              </button>
            </div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading reviewers...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <UserCheck size={28} className="text-[#087F83]" />
              <p className="mt-3 text-base font-bold">No reviewers added yet</p>
              <p className="mt-1 text-xs text-[#536166]">Add qualified reviewers to start assigning submissions.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[#F8F6F0] text-xs font-bold uppercase tracking-wide text-[#536166]">
                  <tr>
                    <th className="px-5 py-3">Reviewer</th>
                    <th className="px-4 py-3">Specialization</th>
                    <th className="px-4 py-3">Institution</th>
                    <th className="px-4 py-3">Assigned / Completed</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0]">
                  {items.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8F6F0]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#202B2F]">{r.fullName}</p>
                        <p className="text-xs text-[#536166]">{r.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#087F83]">{r.specialization}</td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">{r.institution || "—"}</td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[#536166]">{r.assignedCount} / {r.completedCount}</td>
                      <td className="px-5 py-3.5 text-right">
                        <select value={r.status} onChange={(e) => handleStatusChange(r.id, e.target.value as AdminReviewerRecord["status"])} className="rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-semibold outline-none focus:border-[#087F83]">
                          <option value="Active">Active</option>
                          <option value="Busy">Busy</option>
                          <option value="Inactive">Inactive</option>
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
