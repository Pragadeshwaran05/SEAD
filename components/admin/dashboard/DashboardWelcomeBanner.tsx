"use client";

import { RefreshCw, ShieldCheck, UserPlus } from "lucide-react";

interface DashboardWelcomeBannerProps {
  syncing: boolean;
  onAddUser: () => void;
  onSync: () => void;
}

export default function DashboardWelcomeBanner({
  syncing,
  onAddUser,
  onSync,
}: DashboardWelcomeBannerProps) {
  return (
    <section
      aria-label="Welcome banner"
      className="relative overflow-hidden rounded-2xl bg-[#087F83] px-6 py-7 text-white shadow-md sm:px-8 sm:py-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-40 h-44 w-44 rounded-full bg-[#E5A52E]/20"
      />

      <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#06676A] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#E4EFEC]">
            <ShieldCheck size={14} className="text-[#E5A52E]" />
            <span>SEAD Research Administration</span>
          </div>

          <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Welcome back, Administrator
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#E4EFEC] sm:text-base">
            Analyze user growth, research project statuses, publication trends,
            and institutional activity in real time from MongoDB Atlas.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onAddUser}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-5 py-3 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <UserPlus size={18} />
              <span>Add New User</span>
            </button>

            <button
              type="button"
              onClick={onSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-65"
            >
              <RefreshCw size={16} className={syncing ? "animate-spin" : ""} />
              <span>
                {syncing ? "Syncing Platform Data..." : "Sync Platform Data"}
              </span>
            </button>
          </div>
        </div>

        {/* Academic Institution & Analytics Illustration */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 md:flex md:items-center md:justify-center"
        >
          <svg
            width="256"
            height="156"
            viewBox="0 0 256 156"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-sm"
          >
            <rect
              x="8"
              y="10"
              width="240"
              height="136"
              rx="20"
              fill="#06676A"
              stroke="#E4EFEC"
              strokeOpacity="0.25"
              strokeWidth="1.5"
            />
            {/* University Building */}
            <path d="M72 64L128 32L184 64H72Z" fill="#E5A52E" />
            <rect x="80" y="64" width="96" height="8" rx="2" fill="#FFFFFF" />
            <rect x="89" y="74" width="11" height="42" rx="3" fill="#E4EFEC" />
            <rect x="111" y="74" width="11" height="42" rx="3" fill="#E4EFEC" />
            <rect x="134" y="74" width="11" height="42" rx="3" fill="#E4EFEC" />
            <rect x="156" y="74" width="11" height="42" rx="3" fill="#E4EFEC" />
            <rect x="119" y="92" width="18" height="24" rx="9" fill="#202B2F" />
            <rect x="70" y="116" width="116" height="7" rx="3" fill="#FFFFFF" />
            <rect
              x="60"
              y="125"
              width="136"
              height="6"
              rx="3"
              fill="#E4EFEC"
              fillOpacity="0.7"
            />
            {/* Analytics Card Accent */}
            <rect x="22" y="34" width="40" height="32" rx="7" fill="#202B2F" />
            <path
              d="M30 58V50M42 58V44M54 58V47"
              stroke="#E5A52E"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Pie Accent */}
            <circle cx="208" cy="48" r="19" fill="#202B2F" />
            <path
              d="M208 48L208 33A15 15 0 0 1 223 48Z"
              fill="#E5A52E"
            />
            <path
              d="M208 48L223 48A15 15 0 1 1 208 33Z"
              fill="#E4EFEC"
              fillOpacity="0.85"
            />
            {/* Line Sparkle Accent */}
            <rect x="190" y="84" width="46" height="30" rx="7" fill="#202B2F" />
            <path
              d="M198 106L207 98L215 102L228 91"
              stroke="#E5A52E"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
