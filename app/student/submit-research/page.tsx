import { Suspense } from "react";
import type { Metadata } from "next";
import { requireStudentForPage } from "@/lib/student-auth";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import {
  getLatestStudentDraft,
  getStudentHeaderNotifications,
} from "@/lib/research-submissions";
import SubmitResearchClient from "@/components/student/submit-research/SubmitResearchClient";

export const metadata: Metadata = {
  title: "Submit Research | SEAD",
  description:
    "Submit your research proposal, upload supporting documents, and connect with mentors on SEAD.",
};

function SubmitResearchSkeleton() {
  return (
    <div className="flex-1" aria-busy="true" aria-label="Loading Submit Research">
      <div className="border-b-2 border-[#087F83] bg-white px-6 py-4 lg:px-8">
        <div className="h-7 w-44 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="w-full px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
        <div className="h-[620px] w-full animate-pulse rounded-[18px] border border-[#DCE5E2] bg-white" />
      </div>
    </div>
  );
}

async function SubmitResearchLoader({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string; new?: string }>;
}) {
  const auth = await requireStudentForPage();
  if (!auth.authorized) return null;

  const params = await searchParams;
  const startFresh = params.new === "1";

  const [domains, draft, notifSummary] = await Promise.all([
    getConfiguredResearchDomains(),
    startFresh
      ? Promise.resolve(null)
      : getLatestStudentDraft(auth.student.id, params.draft ?? null),
    getStudentHeaderNotifications(auth.student.id),
  ]);

  return (
    <SubmitResearchClient
      initialDraft={draft}
      domains={domains}
      notifications={notifSummary.notifications}
      unreadCount={notifSummary.unreadCount}
    />
  );
}

export default function SubmitResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string; new?: string }>;
}) {
  return (
    <Suspense fallback={<SubmitResearchSkeleton />}>
      <SubmitResearchLoader searchParams={searchParams} />
    </Suspense>
  );
}
