import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface ChartCardProps {
  title: string;
  subtitle: string;
  href?: string;
  linkLabel?: string;
  headerRight?: ReactNode;
  className?: string;
  children: ReactNode;
}

export default function ChartCard({
  title,
  subtitle,
  href,
  linkLabel,
  headerRight,
  className = "",
  children,
}: ChartCardProps) {
  return (
    <article
      className={`flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-[#EDF2F0] pb-3.5">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight text-[#202B2F]">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {headerRight}
          {href && linkLabel && (
            <Link
              href={href}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] transition hover:text-[#06676A]"
            >
              <span>{linkLabel}</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col">{children}</div>
    </article>
  );
}
