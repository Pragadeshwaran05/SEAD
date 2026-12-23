"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, FileText, FolderKanban, Loader2, Search } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminSubmissionListItem } from "@/lib/admin-types";

const TABS = [
  { id: "pending", label: "Pending Review" },
  { id: "approved", label: "Approved" },
  { id: "revision", label: "Revision Requested" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

function badgeStyle(status: string): string {
  const s = status.toLowerCase();
  if (s === "approved" || s === "published" || s === "completed") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "rejected") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  return "border-[#E5A52E]/50 bg-[#FDF3DC] text-[#9A6810]";
}

export default function AdminSubmissionsClient({
  initialStatus = "pending",
}: {
  initialStatus?: string;
}) {
  const [items, setItems] = useState<AdminSubmissionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(TABS.some((t) => t.id === initialStatus) ? initialStatus : "pending");
  const [query, setQuery] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: tab });
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/submissions?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [tab, query]);

  useEffect(() => {
    const t = setTimeout(loadItems, 180);
    return () => clearTimeout(t);
  }, [loadItems]);

  return (
    <>
      <AdminTopHeader
        title="Submission & Approval Management"
        subtitle="Inspect research submissions, papers, and project proposals awaiting admin decisions."
      />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  tab === t.id
                    ? "bg-[#087F83] text-white shadow-sm"
                    : "bg-[#F8F6F0] text-[#536166] hover:text-[#202B2F]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] lg:w-72">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, ref ID, submitter..."
              className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83] focus:bg-white"
            />
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading submissions...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ClipboardCheck size={28} className="text-[#087F83]" />
              <p className="mt-3 text-base font-bold">No submissions in this queue</p>
              <p className="mt-1 text-xs text-[#536166]">Switch tabs or search to view other submission records.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF2F0]">
              {items.map((item) => {
                const Icon = item.source === "project" ? FolderKanban : FileText;
                return (
                  <li key={`${item.source}-${item.id}`} className="p-5 transition hover:bg-[#F8F6F0]/60">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E4EFEC] text-[#087F83]">
                          <Icon size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-[#087F83]">
                              {item.sourceLabel}
                            </span>
                            {item.referenceId && (
                              <span className="rounded bg-[#F8F6F0] px-2 py-0.5 font-mono text-[11px] text-[#536166]">
                                {item.referenceId}
                              </span>
                            )}
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeStyle(item.status)}`}>
                              {item.status.replace(/_/g, " ")}
                            </span>
                          </div>
                          <h3 className="mt-1 truncate text-base font-bold text-[#202B2F]">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#536166]">
                            {item.domain}
                            {item.submitterName ? ` · Submitted by ${item.submitterName}` : ""}
                            {item.submittedAt
                              ? ` · ${new Date(item.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/admin/submissions/${item.id}?source=${item.source}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#06676A]"
                      >
                        Review Submission
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
