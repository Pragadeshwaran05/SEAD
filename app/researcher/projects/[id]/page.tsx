import { Suspense } from "react";
import type { Metadata } from "next";
import ResearcherProjectDetailClient from "@/components/researcher/ResearcherProjectDetailClient";

export const metadata: Metadata = { title: "Project Details | SEAD" };

async function DetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResearcherProjectDetailClient id={id} />;
}

export default function ResearcherProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading project details...</div>}>
      <DetailLoader params={params} />
    </Suspense>
  );
}
