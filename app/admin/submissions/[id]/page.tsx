import { Suspense } from "react";
import type { Metadata } from "next";
import AdminSubmissionDetailClient from "@/components/admin/AdminSubmissionDetailClient";
import type { ApprovalItemSource } from "@/lib/admin-types";

export const metadata: Metadata = {
  title: "Review Submission | SEAD Admin",
};

async function DetailLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const raw = sp.source;
  const source: ApprovalItemSource | undefined =
    raw === "research_submission" || raw === "paper" || raw === "project"
      ? raw
      : undefined;
  return <AdminSubmissionDetailClient id={id} source={source} />;
}

export default function AdminSubmissionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading submission review...</div>}>
      <DetailLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
