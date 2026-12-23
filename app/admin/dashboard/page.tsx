import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdminForPage } from "@/lib/admin-auth";
import { getAdminDashboardData } from "@/lib/admin-dashboard";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard | SEAD",
  description:
    "Monitor platform users, research projects, submissions, and approvals across SEAD.",
};

function AdminDashboardSkeleton() {
  return (
    <div className="flex-1">
      <div className="border-b border-[#DCE5E2] bg-white px-6 py-4 lg:px-8">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-44 animate-pulse rounded-2xl bg-[#087F83]/20" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white lg:col-span-4" />
          <div className="h-80 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white lg:col-span-5" />
          <div className="h-80 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white lg:col-span-3" />
        </div>
      </div>
    </div>
  );
}

async function AdminDashboardLoader() {
  const auth = await requireAdminForPage();
  if (!auth.authorized) return null;
  const data = await getAdminDashboardData(auth.admin, { range: "6m" });
  return <AdminDashboardClient initialData={data} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardLoader />
    </Suspense>
  );
}
