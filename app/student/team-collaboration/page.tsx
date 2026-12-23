import { Suspense } from "react";
import type { Metadata } from "next";
import { requireStudentForPage } from "@/lib/student-auth";
import { getStudentHeaderNotifications } from "@/lib/research-submissions";
import { getInitialTeamCollaborationData } from "@/lib/team-service";
import TeamCollaborationClient from "@/components/student/team-collaboration/TeamCollaborationClient";

export const metadata: Metadata = {
  title: "Team Collaboration | SEAD",
  description:
    "Work together, share resources, manage tasks, and coordinate your research project on SEAD.",
};

function TeamCollaborationSkeleton() {
  return (
    <div
      className="flex-1"
      aria-busy="true"
      aria-label="Loading Team Collaboration"
    >
      <div className="border-b-2 border-[#087F83] bg-white px-6 py-4 lg:px-8">
        <div className="h-7 w-52 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="space-y-5 px-4 py-5 sm:px-6 lg:px-7">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl border border-[#DCE5E2] bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[305px_minmax(0,1fr)]">
          <div className="h-[460px] animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
          <div className="h-[460px] animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
        </div>
      </div>
    </div>
  );
}

async function TeamCollaborationLoader({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const auth = await requireStudentForPage();
  if (!auth.authorized) return null;

  const params = await searchParams;
  const [initialData, notifSummary] = await Promise.all([
    getInitialTeamCollaborationData(auth.student, params.team ?? null),
    getStudentHeaderNotifications(auth.student.id),
  ]);

  return (
    <TeamCollaborationClient
      initialData={initialData}
      notifications={notifSummary.notifications}
      unreadCount={notifSummary.unreadCount}
    />
  );
}

export default function TeamCollaborationPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  return (
    <Suspense fallback={<TeamCollaborationSkeleton />}>
      <TeamCollaborationLoader searchParams={searchParams} />
    </Suspense>
  );
}
