import { Suspense } from "react";
import type { Metadata } from "next";
import { requireStudentForPage } from "@/lib/student-auth";
import { getStudentDashboardData } from "@/lib/student-dashboard";
import { getStudentSubmissionsList } from "@/lib/research-submissions";
import StudentProjectsClient from "@/components/student/StudentProjectsClient";

export const metadata: Metadata = {
  title: "My Projects | SEAD",
  description:
    "View your submitted research proposals, saved drafts, and active SEAD projects.",
};

function ProjectsSkeleton() {
  return (
    <div className="flex-1 p-6 lg:p-8">
      <div className="h-8 w-44 animate-pulse rounded bg-[#E4EFEC]" />
      <div className="mt-6 h-56 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
    </div>
  );
}

async function ProjectsLoader() {
  const auth = await requireStudentForPage();
  if (!auth.authorized) return null;

  const [submissions, dashboardData] = await Promise.all([
    getStudentSubmissionsList(auth.student.id),
    getStudentDashboardData(auth.student),
  ]);

  return (
    <StudentProjectsClient
      submissions={submissions}
      projects={dashboardData.ongoingProjects}
      notifications={dashboardData.notifications}
      unreadCount={dashboardData.unreadNotificationsCount}
    />
  );
}

export default function StudentProjectsPage() {
  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <ProjectsLoader />
    </Suspense>
  );
}
