import { Suspense } from "react";
import type { Metadata } from "next";
import { requireStudentForPage } from "@/lib/student-auth";
import { getStudentDashboardData } from "@/lib/student-dashboard";
import StudentDashboardClient from "@/components/student/StudentDashboardClient";

export const metadata: Metadata = {
  title: "Student Dashboard | SEAD",
  description:
    "Track your research projects, progress milestones, mentor updates, and upcoming tasks on SEAD.",
};

function DashboardSkeleton() {
  return (
    <div className="flex-1">
      <div className="border-b border-[#DCE5E2] bg-white px-6 py-4 lg:px-8">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="h-44 animate-pulse rounded-2xl bg-[#087F83]/20" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white lg:col-span-5" />
        </div>
      </div>
    </div>
  );
}

async function StudentDashboardLoader() {
  const auth = await requireStudentForPage();

  if (!auth.authorized) {
    return null;
  }

  const dashboardData = await getStudentDashboardData(auth.student);
  return <StudentDashboardClient initialData={dashboardData} />;
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <StudentDashboardLoader />
    </Suspense>
  );
}
