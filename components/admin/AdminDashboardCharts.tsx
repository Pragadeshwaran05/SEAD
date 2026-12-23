"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Loader2 } from "lucide-react";
import type {
  ProjectStatusItem,
  SubmissionTrendPoint,
  TrendRange,
} from "@/lib/admin-types";

interface ProjectStatusChartProps {
  total: number;
  items: ProjectStatusItem[];
}

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function ProjectStatusChart({ total, items }: ProjectStatusChartProps) {
  const mounted = useIsClient();

  const hasProjects = total > 0;
  const chartData = hasProjects
    ? items.filter((item) => item.count > 0)
    : [{ status: "No Projects", count: 1, percentage: 0, color: "#E4EFEC" }];

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4">
      <div className="relative h-48 w-full max-w-[210px]">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={84}
                paddingAngle={hasProjects ? 2 : 0}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Pie>
              {hasProjects && (
                <Tooltip
                  formatter={(value, name) => [`${value ?? 0} projects`, String(name ?? "")]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #DCE5E2",
                    fontSize: "12px",
                    boxShadow: "0 10px 25px rgba(32,43,47,0.08)",
                  }}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="h-40 w-40 animate-pulse rounded-full border-[18px] border-[#E4EFEC]" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-[#202B2F]">
            {total.toLocaleString()}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#536166]">
            {total === 1 ? "Project" : "Projects"}
          </span>
        </div>
      </div>

      {/* Status Legend */}
      <ul className="w-full space-y-2">
        {items.map((item) => (
          <li
            key={item.status}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate font-medium text-[#202B2F]">
                {item.status}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 tabular-nums">
              <span className="font-bold text-[#202B2F]">{item.count}</span>
              <span className="w-9 text-right text-[#536166]">
                {item.percentage}%
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SubmissionsTrendChartProps {
  range: TrendRange;
  year: number;
  availableYears: number[];
  totalInRange: number;
  points: SubmissionTrendPoint[];
  loading: boolean;
  onRangeChange: (nextRange: TrendRange, nextYear: number) => void;
}

export function SubmissionsTrendChart({
  range,
  year,
  availableYears,
  totalInRange,
  points,
  loading,
  onRangeChange,
}: SubmissionsTrendChartProps) {
  const mounted = useIsClient();

  const maxCount = Math.max(1, ...points.map((p) => p.count));

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      {/* Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] p-0.5">
          {(
            [
              { id: "6m", label: "6 Months" },
              { id: "12m", label: "12 Months" },
              { id: "year", label: "By Year" },
            ] as const
          ).map((tab) => {
            const active = range === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={loading}
                onClick={() => onRangeChange(tab.id, year)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#087F83] text-white shadow-sm"
                    : "text-[#536166] hover:text-[#202B2F]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {range === "year" && (
          <select
            aria-label="Select year"
            value={year}
            disabled={loading}
            onChange={(e) => onRangeChange("year", Number(e.target.value))}
            className="rounded-lg border border-[#DCE5E2] bg-white px-2.5 py-1 text-xs font-semibold text-[#202B2F] outline-none focus:border-[#087F83]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Bar Chart */}
      <div className="relative h-56 w-full">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/75 backdrop-blur-[1px]">
            <Loader2 size={20} className="animate-spin text-[#087F83]" />
          </div>
        )}

        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={points}
              margin={{ top: 10, right: 6, left: -24, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#EDF2F0"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#536166" }}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, Math.max(4, maxCount + 1)]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#536166" }}
              />
              <Tooltip
                cursor={{ fill: "#E4EFEC", opacity: 0.45 }}
                formatter={(value) => [`${value ?? 0} submissions`, "Count"]}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #DCE5E2",
                  fontSize: "12px",
                  boxShadow: "0 10px 25px rgba(32,43,47,0.08)",
                }}
              />
              <Bar
                dataKey="count"
                fill="#087F83"
                radius={[6, 6, 0, 0]}
                maxBarSize={34}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[#EDF2F0] pt-2.5 text-xs text-[#536166]">
        <span>
          Total in selected period:{" "}
          <strong className="font-bold text-[#202B2F]">{totalInRange}</strong>
        </span>
        {totalInRange === 0 && (
          <span className="italic text-[#7A8A90]">No submissions in range</span>
        )}
      </div>
    </div>
  );
}
