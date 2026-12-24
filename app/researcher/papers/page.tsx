import { Suspense } from "react";
import type { Metadata } from "next";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import ResearcherPapersClient from "@/components/researcher/ResearcherPapersClient";

export const metadata: Metadata = { title: "Research Paper Management | SEAD" };

async function PapersLoader() {
  const domains = await getConfiguredResearchDomains();
  return <ResearcherPapersClient domains={domains} />;
}

export default function ResearcherPapersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading papers...</div>}>
      <PapersLoader />
    </Suspense>
  );
}
