"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";

export default function StudentDashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <StudentTopHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertCircle size={24} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-[#202B2F]">
            Unable to load Student Dashboard
          </h2>
          <p className="mt-2 text-sm text-[#536166]">
            We could not retrieve your research workspace records from the
            database right now. Please try again.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
            >
              <RefreshCw size={16} />
              <span>Retry</span>
            </button>
            <Link
              href="/login"
              className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] px-5 py-2.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#E4EFEC]"
            >
              Return to Login
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
