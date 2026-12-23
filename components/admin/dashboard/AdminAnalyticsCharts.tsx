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
import { Loader2 } from "lucide-react";
import ChartLegend from "@/components/admin/dashboard/ChartLegend";
import type {
  ApprovalStatusChartItem,
  DomainDistributionItem,
  InstitutionActivityItem,
  ProjectChartStatusItem,
  SubmissionTrendPoint,
  TrendRange,
  UserDistributionItem,
} from "@/lib/admin-types";

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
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

/* =====================================================================
   Chart 1 – User Distribution (Doughnut)
   ===================================================================== */
export function UserDistributionChart({
  total,
  items,
}: {
  total: number;
  items: UserDistributionItem[];
}) {
  const mounted = useIsClient();
  const hasData = total > 0;
  const chartData = hasData
    ? items.filter((item) => item.count > 0)
    : [{ role: "empty", label: "No Users", count: 1, percentage: 0, color: "#E4EFEC" }];

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4">
      <div className="relative h-52 w-full max-w-[220px]">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={88}
                paddingAngle={hasData ? 2 : 0}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.role} fill={entry.color} />
                ))}
              </Pie>
              {hasData && (
                <Tooltip
                  formatter={(value, name, props) => {
                    const pct = (props?.payload as { percentage?: number })?.percentage ?? 0;
                    return [`${value ?? 0} (${pct}%)`, String(name ?? "")];
                  }}
                  contentStyle={TOOLTIP_STYLE}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="h-44 w-44 animate-pulse rounded-full border-[20px] border-[#E4EFEC]" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-[#202B2F] tabular-nums">
            {total.toLocaleString()}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#536166]">
            Users
          </span>
        </div>
      </div>

      <ChartLegend
        columns={2}
        items={items.map((item) => ({
          label: item.label,
          color: item.color,
          count: item.count,
          percentage: item.percentage,
        }))}
      />
    </div>
  );
}

/* =====================================================================
   Chart 2 – Research Project Status (Doughnut)
   ===================================================================== */
export function ProjectStatusDoughnutChart({
  total,
  items,
}: {
  total: number;
  items: ProjectChartStatusItem[];
}) {
  const mounted = useIsClient();
  const hasData = total > 0;
  const chartData = hasData
    ? items.filter((item) => item.count > 0)
    : [{ status: "No Projects", count: 1, percentage: 0, color: "#E4EFEC" }];

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4">
      <div className="relative h-52 w-full max-w-[220px]">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={88}
                paddingAngle={hasData ? 2 : 0}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Pie>
              {hasData && (
                <Tooltip
                  formatter={(value, name, props) => {
                    const pct = (props?.payload as { percentage?: number })?.percentage ?? 0;
                    return [`${value ?? 0} (${pct}%)`, String(name ?? "")];
                  }}
                  contentStyle={TOOLTIP_STYLE}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="h-44 w-44 animate-pulse rounded-full border-[20px] border-[#E4EFEC]" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-[#202B2F] tabular-nums">
            {total.toLocaleString()}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#536166]">
            {total === 1 ? "Project" : "Projects"}
          </span>
        </div>
      </div>

      <ChartLegend
        columns={2}
        items={items.map((item) => ({
          label: item.status,
          color: item.color,
          count: item.count,
          percentage: item.percentage,
        }))}
      />

      {!hasData && (
        <p className="w-full rounded-xl bg-[#F8F6F0] px-3 py-2 text-center text-[11px] text-[#536166]">
          No project records exist in MongoDB yet. Counts will update automatically once projects are created.
        </p>
      )}
    </div>
  );
}

/* =====================================================================
   Chart 3 – Paper Submission Trends (Line Chart: Submissions & Publications)
   ===================================================================== */
export function PaperSubmissionTrendsLineChart({
  range,
  year,
  availableYears,
  totalSubmissions,
  totalPublications,
  points,
  loading,
  onRangeChange,
}: {
  range: TrendRange;
  year: number;
  availableYears: number[];
  totalSubmissions: number;
  totalPublications: number;
  points: SubmissionTrendPoint[];
  loading: boolean;
  onRangeChange: (nextRange: TrendRange, nextYear: number) => void;
}) {
  const mounted = useIsClient();
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.submissions, p.publications))
  );

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      {/* Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] p-0.5">
          {(
            [
              { id: "6m", label: "Last 6 Months" },
              { id: "12m", label: "Last 12 Months" },
              { id: "year", label: "By Year" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={loading}
              onClick={() => onRangeChange(tab.id, year)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                range === tab.id
                  ? "bg-[#087F83] text-white shadow-sm"
                  : "text-[#536166] hover:text-[#202B2F]"
              }`}
            >
              {tab.label}
            </button>
          ))}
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

      {/* Line Chart */}
      <div className="relative h-64 w-full">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/75 backdrop-blur-[1px]">
            <Loader2 size={20} className="animate-spin text-[#087F83]" />
          </div>
        )}

        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 10, right: 16, left: -18, bottom: 0 }}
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
                domain={[0, Math.max(4, maxVal + 1)]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#536166" }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend
                verticalAlign="top"
                height={28}
                iconType="circle"
                wrapperStyle={{ fontSize: "12px" }}
              />
              <Line
                type="monotone"
                dataKey="submissions"
                name="Submissions"
                stroke="#087F83"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#087F83" }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                dataKey="publications"
                name="Publications"
                stroke="#E5A52E"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#E5A52E" }}
                activeDot={{ r: 5.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-2.5 text-xs text-[#536166]">
        <span>
          Submissions:{" "}
          <strong className="font-bold text-[#087F83]">{totalSubmissions}</strong>
          {" · "}Publications:{" "}
          <strong className="font-bold text-[#B87D14]">{totalPublications}</strong>
        </span>
        {totalSubmissions === 0 && totalPublications === 0 && (
          <span className="italic text-[#7A8A90]">No records in selected range</span>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   Chart 4 – Submission Approval Status (Bar Chart)
   ===================================================================== */
export function SubmissionApprovalBarChart({
  total,
  items,
}: {
  total: number;
  items: ApprovalStatusChartItem[];
}) {
  const mounted = useIsClient();
  const maxVal = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <div className="h-64 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={items}
              margin={{ top: 10, right: 12, left: -18, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#EDF2F0"
              />
              <XAxis
                dataKey="status"
                axisLine={false}
                tickLine={false}
                interval={0}
                tick={{ fontSize: 10.5, fill: "#536166" }}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, Math.max(4, maxVal + 1)]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#536166" }}
              />
              <Tooltip
                cursor={{ fill: "#E4EFEC", opacity: 0.45 }}
                formatter={(value) => [`${value ?? 0} records`, "Count"]}
                contentStyle={TOOLTIP_STYLE}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                {items.map((entry) => (
                  <Cell key={entry.status} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[#EDF2F0] pt-2.5 text-xs text-[#536166]">
        <span>
          Total reviewed &amp; active:{" "}
          <strong className="font-bold text-[#202B2F]">{total}</strong>
        </span>
        {total === 0 && <span className="italic text-[#7A8A90]">No submissions yet</span>}
      </div>
    </div>
  );
}

/* =====================================================================
   Chart 5 – Institution-wise Research Activity (Horizontal Bar Chart)
   ===================================================================== */
export function InstitutionActivityBarChart({
  totalProjects,
  totalSubmissions,
  items,
}: {
  totalProjects: number;
  totalSubmissions: number;
  items: InstitutionActivityItem[];
}) {
  const mounted = useIsClient();

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE5E2] bg-[#F8F6F0]/60 px-6 py-14 text-center">
        <p className="text-sm font-bold text-[#202B2F]">
          No institutional research activity yet
        </p>
        <p className="mt-1 max-w-sm text-xs text-[#536166]">
          Institution project and submission counts will appear here automatically as records are added to MongoDB.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-between gap-3">
      <div className="h-64 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={items}
              layout="vertical"
              margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#EDF2F0"
              />
              <XAxis
                type="number"
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#536166" }}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={132}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#202B2F" }}
              />
              <Tooltip
                cursor={{ fill: "#E4EFEC", opacity: 0.4 }}
                labelFormatter={(_label, payload) =>
                  (payload?.[0]?.payload as InstitutionActivityItem | undefined)
                    ?.institution ?? ""
                }
                contentStyle={TOOLTIP_STYLE}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: "11.5px" }}
              />
              <Bar
                dataKey="projects"
                name="Projects"
                stackId="a"
                fill="#087F83"
                radius={[0, 0, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="submissions"
                name="Submissions / Papers"
                stackId="a"
                fill="#E5A52E"
                radius={[0, 6, 6, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-xl bg-[#F8F6F0]" />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-2.5 text-xs text-[#536166]">
        <span>
          Projects:{" "}
          <strong className="font-bold text-[#087F83]">{totalProjects}</strong>
          {" · "}Submissions / Papers:{" "}
          <strong className="font-bold text-[#B87D14]">{totalSubmissions}</strong>
        </span>
        <span>Top {items.length} institutions</span>
      </div>
    </div>
  );
}

/* =====================================================================
   Chart 6 – Research Domain Distribution (Pie Chart)
   ===================================================================== */
export function ResearchDomainPieChart({
  total,
  items,
}: {
  total: number;
  items: DomainDistributionItem[];
}) {
  const mounted = useIsClient();
  const hasData = total > 0;
  const chartData = hasData
    ? items.filter((i) => i.count > 0)
    : [{ domain: "No Domains", count: 1, percentage: 0, color: "#E4EFEC" }];

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4 sm:flex-row">
      <div className="h-56 w-full max-w-[230px] shrink-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="count"
                nameKey="domain"
                cx="50%"
                cy="50%"
                outerRadius={88}
                stroke="#FFFFFF"
                strokeWidth={2}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.domain} fill={entry.color} />
                ))}
              </Pie>
              {hasData && (
                <Tooltip
                  formatter={(value, name, props) => {
                    const pct = (props?.payload as { percentage?: number })?.percentage ?? 0;
                    return [`${value ?? 0} (${pct}%)`, String(name ?? "")];
                  }}
                  contentStyle={TOOLTIP_STYLE}
                />
              )}
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="h-44 w-44 animate-pulse rounded-full bg-[#E4EFEC]" />
          </div>
        )}
      </div>

      <div className="w-full flex-1 space-y-3">
        <ChartLegend
          items={items.map((item) => ({
            label: item.domain,
            color: item.color,
            count: item.count,
            percentage: item.percentage,
          }))}
        />
        {!hasData && (
          <p className="rounded-xl bg-[#F8F6F0] px-3 py-2 text-[11px] text-[#536166]">
            No categorized research records yet.
          </p>
        )}
      </div>
    </div>
  );
}
