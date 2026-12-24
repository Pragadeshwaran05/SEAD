import { Suspense } from "react";
import type { Metadata } from "next";
import { requireResearcherForPage } from "@/lib/researcher-auth";
import { getResearcherDashboardData } from "@/lib/researcher-dashboard";
import ResearcherDashboardClient from "@/components/researcher/ResearcherDashboardClient";

export const metadata: Metadata = {
  title: "Researcher Dashboard | SEAD",
};

async function DashboardLoader() {
  const auth = await requireResearcherForPage();
  if (!auth.authorized) return null;
  const data = await getResearcherDashboardData(auth.researcher);
  return <ResearcherDashboardClient initialData={data} />;
}

export default function ResearcherDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading researcher dashboard...</div>}>
      <DashboardLoader />
    </Suspense>
  );
}
