"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminInstitutionRecord } from "@/lib/admin-types";

export default function AdminInstitutionsClient({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const [items, setItems] = useState<AdminInstitutionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("University / College");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      const res = await fetch(`/api/admin/institutions${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items ?? []);
      }
    } catch {
      setFeedback({ type: "error", message: "Unable to load institutions." });
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const t = setTimeout(loadItems, 180);
    return () => clearTimeout(t);
  }, [loadItems]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/institutions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim(),
          type,
          contactEmail: contactEmail.trim(),
          status: "Verified",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Failed to add institution." });
        return;
      }
      setName("");
      setLocation("");
      setContactEmail("");
      setShowForm(false);
      setFeedback({ type: "success", message: "Institution registered successfully." });
      loadItems();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: AdminInstitutionRecord["status"]) {
    try {
      const res = await fetch("/api/admin/institutions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setFeedback({ type: "success", message: "Institution status updated." });
        loadItems();
      }
    } catch {
      setFeedback({ type: "error", message: "Unable to update status." });
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Institution Management"
        subtitle="Manage colleges, universities, and research partners registered on SEAD."
      />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
              {feedback.message}
            </div>
            <button type="button" onClick={() => setFeedback(null)} className="text-xs font-bold underline">
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search institutions..."
              className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83] focus:bg-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645]"
          >
            <Plus size={16} />
            Register Institution
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Institution Name *"
              className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
            >
              <option>University / College</option>
              <option>Research Institute</option>
              <option>Industry Partner</option>
            </select>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Contact Email"
              className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
            />
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-sm font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="rounded-xl bg-[#087F83] px-5 py-2 text-sm font-bold text-white hover:bg-[#06676A] disabled:opacity-60">
                {submitting ? "Saving..." : "Save Institution"}
              </button>
            </div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading institutions...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Building2 size={28} className="text-[#087F83]" />
              <p className="mt-3 text-base font-bold">No institutions found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-[#F8F6F0] text-xs font-bold uppercase tracking-wide text-[#536166]">
                  <tr>
                    <th className="px-5 py-3">Institution</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Users</th>
                    <th className="px-4 py-3">Projects</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0]">
                  {items.map((inst) => (
                    <tr key={inst.id} className="hover:bg-[#F8F6F0]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#202B2F]">{inst.name}</p>
                        <p className="text-xs text-[#536166]">
                          {inst.location || inst.contactEmail || "Details not yet added"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">{inst.type}</td>
                      <td className="px-4 py-3.5 font-bold tabular-nums text-[#202B2F]">{inst.usersCount}</td>
                      <td className="px-4 py-3.5 tabular-nums text-[#536166]">{inst.projectsCount}</td>
                      <td className="px-4 py-3.5">
                        {inst.source === "collection" ? (
                          <select
                            value={inst.status}
                            onChange={(e) =>
                              handleStatusChange(inst.id, e.target.value as AdminInstitutionRecord["status"])
                            }
                            className="rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-semibold outline-none focus:border-[#087F83]"
                          >
                            <option value="Verified">Verified</option>
                            <option value="Pending">Pending</option>
                            <option value="Suspended">Suspended</option>
                          </select>
                        ) : (
                          <span className="rounded-full border border-[#E5A52E]/40 bg-[#FDF3DC] px-2.5 py-0.5 text-xs font-bold text-[#9A6810]">
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-[#536166]">
                        {inst.source === "collection" ? "Registered" : "User profiles"}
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
