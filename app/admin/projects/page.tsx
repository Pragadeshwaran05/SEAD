import { Suspense } from "react";
import type { Metadata } from "next";
import AdminProjectsClient from "@/components/admin/AdminProjectsClient";

export const metadata: Metadata = { title: "Research Project Management | SEAD Admin" };

async function ProjectsLoader({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  return <AdminProjectsClient initialQuery={sp.q ?? ""} />;
}

export default function AdminProjectsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading projects...</div>}>
      <ProjectsLoader searchParams={searchParams} />
    </Suspense>
  );
}
