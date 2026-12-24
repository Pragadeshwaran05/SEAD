"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ContributionPoint,
  MonthlyPaperTrendPoint,
  ProjectProgressPoint,
  PublicationStatusSlice,
} from "@/lib/researcher-types";

const emptySubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid #DCE5E2",
  fontSize: "12px",
  backgroundColor: "#FFFFFF",
  boxShadow: "0 10px 25px rgba(32, 43, 47, 0.08)",
};

export function ProjectProgressChart({ data }: { data: ProjectProgressPoint[] }) {
  const mounted = useIsClient();
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#DCE5E2] bg-[#F8F6F0]/60 px-4 text-center text-xs text-[#536166]">
        No active research projects yet. Create a project to track progress here.
      </div>
    );
  }
  return (
    <div className="h-60 w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF2F0" />
            <XAxis dataKey="shortTitle" axisLine={false} tickLine={false} tick={{ fontSize: 10.5, fill: "#536166" }} />
            <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#536166" }} unit="%" />
            <Tooltip formatter={(val) => [`${val ?? 0}%`, "Progress"]} contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="progress" fill="#087F83" radius={[6, 6, 0, 0]} maxBarSize={38} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
      )}
    </div>
  );
}

export function MonthlySubmissionTrendChart({ data }: { data: MonthlyPaperTrendPoint[] }) {
  const mounted = useIsClient();
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.submitted, d.published)));

  return (
    <div className="h-60 w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 14, left: -18, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF2F0" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#536166" }} />
            <YAxis allowDecimals={false} domain={[0, Math.max(4, maxVal + 1)]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#536166" }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: "11.5px" }} />
            <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#087F83" strokeWidth={2.5} dot={{ r: 3.5 }} />
            <Line type="monotone" dataKey="published" name="Published" stroke="#E5A52E" strokeWidth={2.5} dot={{ r: 3.5 }} />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
      )}
    </div>
  );
}

export function PublicationStatusChart({ data }: { data: PublicationStatusSlice[] }) {
  const mounted = useIsClient();
  const total = data.reduce((sum, s) => sum + s.count, 0);
  const chartData = total > 0 ? data.filter((s) => s.count > 0) : [{ status: "No Papers", count: 1, color: "#E4EFEC" }];

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-52 w-full max-w-[200px] shrink-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={56} outerRadius={80} stroke="none">
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Pie>
              {total > 0 && <Tooltip contentStyle={TOOLTIP_STYLE} />}
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-full bg-[#E4EFEC]" />
        )}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-[#202B2F]">{total}</span>
          <span className="text-[10px] font-semibold uppercase text-[#536166]">Papers</span>
        </div>
      </div>

      <ul className="w-full space-y-2">
        {data.map((item) => (
          <li key={item.status} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-[#202B2F]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.status}
            </span>
            <span className="font-bold tabular-nums text-[#202B2F]">{item.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ResearchContributionChart({ data }: { data: ContributionPoint[] }) {
  const mounted = useIsClient();
  const maxVal = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="h-52 w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF2F0" />
            <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#536166" }} />
            <YAxis allowDecimals={false} domain={[0, Math.max(4, maxVal + 1)]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#536166" }} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={38}>
              {data.map((entry) => (
                <Cell key={entry.metric} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
      )}
    </div>
  );
}
