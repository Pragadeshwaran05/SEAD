"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export default function AdminDashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle size={24} />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[#202B2F]">
          Unable to load dashboard
        </h2>
        <p className="mt-1.5 text-sm text-[#536166]">
          There was a problem fetching real-time data from the SEAD database.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
        >
          <RefreshCw size={15} />
          Retry
        </button>
      </div>
    </main>
  );
}
