import { Suspense } from "react";
import type { Metadata } from "next";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import ResearcherPublicationsClient from "@/components/researcher/ResearcherPublicationsClient";

export const metadata: Metadata = { title: "My Publications | SEAD" };

async function PublicationsLoader() {
  const domains = await getConfiguredResearchDomains();
  return <ResearcherPublicationsClient domains={domains} />;
}

export default function ResearcherPublicationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading publications...</div>}>
      <PublicationsLoader />
    </Suspense>
  );
}
