import { Suspense } from "react";
import type { Metadata } from "next";
import AdminPapersClient from "@/components/admin/AdminPapersClient";

export const metadata: Metadata = { title: "Research Paper Management | SEAD Admin" };

async function PapersLoader({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const sp = await searchParams;
  return <AdminPapersClient initialQuery={sp.q ?? ""} initialStatus={sp.status ?? "all"} />;
}

export default function AdminPapersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading papers...</div>}>
      <PapersLoader searchParams={searchParams} />
    </Suspense>
  );
}
