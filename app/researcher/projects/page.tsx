import { Suspense } from "react";
import type { Metadata } from "next";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import ResearcherProjectsClient from "@/components/researcher/ResearcherProjectsClient";

export const metadata: Metadata = { title: "My Research Projects | SEAD" };

async function ProjectsLoader({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [domains, sp] = await Promise.all([getConfiguredResearchDomains(), searchParams]);
  return <ResearcherProjectsClient domains={domains} initialStatus={sp.status ?? "all"} />;
}

export default function ResearcherProjectsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading projects...</div>}>
      <ProjectsLoader searchParams={searchParams} />
    </Suspense>
  );
}
