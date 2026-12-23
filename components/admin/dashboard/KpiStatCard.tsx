import Link from "next/link";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import type { KpiStat } from "@/lib/admin-types";

interface KpiStatCardProps {
  label: string;
  stat: KpiStat;
  href: string;
  icon: LucideIcon;
  iconBgClass: string;
  hoverBorderClass: string;
  helperText: string;
}

export default function KpiStatCard({
  label,
  stat,
  href,
  icon: Icon,
  iconBgClass,
  hoverBorderClass,
  helperText,
}: KpiStatCardProps) {
  const change = stat.changePercent;

  return (
    <Link
      href={href}
      className={`group flex flex-col justify-between rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${hoverBorderClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBgClass}`}
        >
          <Icon size={21} />
        </div>

        {change !== null ? (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              change >= 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-600"
            }`}
            title={`This month: ${stat.currentMonthCount} vs previous month: ${stat.previousMonthCount}`}
          >
            {change >= 0 ? (
              <TrendingUp size={12} />
            ) : (
              <TrendingDown size={12} />
            )}
            {change >= 0 ? `+${change}%` : `${change}%`}
          </span>
        ) : (
          <span className="rounded-full bg-[#F8F6F0] px-2 py-0.5 text-[10px] font-semibold text-[#536166]">
            Live
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-3xl font-extrabold tracking-tight text-[#202B2F] tabular-nums">
          {stat.count.toLocaleString()}
        </p>
        <p className="mt-1 text-sm font-bold text-[#202B2F] transition-colors group-hover:text-[#087F83]">
          {label}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[#536166]">
          {change !== null
            ? `${change >= 0 ? "+" : ""}${change}% vs previous month`
            : helperText}
        </p>
      </div>
    </Link>
  );
}
