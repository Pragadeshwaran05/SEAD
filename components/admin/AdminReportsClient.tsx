"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminActivityItem, AdminReportsData } from "@/lib/admin-types";

const emptySubscribe = () => () => {};
export default function AdminReportsClient() {
  const [reports, setReports] = useState<AdminReportsData | null>(null);
  const [activities, setActivities] = useState<AdminActivityItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalActivities, setTotalActivities] = useState(0);
  const [loading, setLoading] = useState(true);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/reports", { cache: "no-store" }).then((r) => r.json()),
      fetch(`/api/admin/activities?page=${page}&limit=15`, {
        cache: "no-store",
      }).then((r) => r.json()),
    ])
      .then(([repData, actData]) => {
        if (!active) return;
        if (repData?.success) setReports(repData.data);
        if (actData?.success) {
          setActivities(actData.items ?? []);
          setTotalPages(actData.totalPages ?? 1);
          setTotalActivities(actData.total ?? 0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <>
      <AdminTopHeader
        title="Reports & Analytics"
        subtitle="Comprehensive platform metrics, role breakdowns, research domains, and audit history."
      />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-[#202B2F]">
            Live Platform Analytics Report
          </p>
          <a
            href="/api/admin/reports?format=csv"
            className="inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-4 py-2 text-xs font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645]"
          >
            <Download size={15} /> Export CSV Report
          </a>
        </div>

        {loading && !reports ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Generating analytics...
          </div>
        ) : reports ? (
          <>
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {Object.entries(reports.totals).map(([key, value]) => (
                <div key={key} className="rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold capitalize text-[#536166]">
                    {key.replace(/([A-Z])/g, " $1")}
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[#202B2F]">
                    {value.toLocaleString()}
                  </p>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-[#202B2F]">Users by Role</h2>
                <div className="mt-4 h-64 w-full">
                  {mounted && reports.roleDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reports.roleDistribution} margin={{ left: -20, right: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF2F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#536166" }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#536166" }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#087F83" radius={[6, 6, 0, 0]} maxBarSize={42} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#536166]">
                      No user distribution data available.
                    </div>
                  )}
                </div>
              </article>

              <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-[#202B2F]">Research Domains</h2>
                <div className="mt-4 h-64 w-full">
                  {mounted && reports.domainDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reports.domainDistribution} margin={{ left: -20, right: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF2F0" />
                        <XAxis dataKey="domain" tick={{ fontSize: 10, fill: "#536166" }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#536166" }} axisLine={false} tickLine={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#E5A52E" radius={[6, 6, 0, 0]} maxBarSize={42} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#536166]">
                      No domain data recorded yet.
                    </div>
                  )}
                </div>
              </article>
            </section>
          </>
        ) : null}

        {/* Full Paginated Platform Activity Log */}
        <section id="activities" className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#EDF2F0] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#202B2F]">
                All Platform Activities ({totalActivities})
              </h2>
              <p className="text-xs text-[#536166]">
                Full chronological log of platform events and admin decisions
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5E2] disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="font-semibold text-[#202B2F]">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5E2] disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          {activities.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#536166]">No activity logs recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[#F8F6F0] text-xs font-bold uppercase tracking-wide text-[#536166]">
                  <tr>
                    <th className="px-5 py-3">Event</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-5 py-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0]">
                  {activities.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8F6F0]/60">
                      <td className="px-5 py-3 font-bold text-[#202B2F]">{a.title}</td>
                      <td className="px-4 py-3 text-xs text-[#536166]">{a.description}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#087F83]">{a.subject || "—"}</td>
                      <td className="px-5 py-3 text-right text-xs text-[#536166]">
                        {new Date(a.timestamp).toLocaleString()}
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
