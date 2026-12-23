import { Suspense } from "react";
import type { Metadata } from "next";
import AdminInstitutionsClient from "@/components/admin/AdminInstitutionsClient";

export const metadata: Metadata = { title: "Institution Management | SEAD Admin" };

async function InstitutionsLoader({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  return <AdminInstitutionsClient initialQuery={sp.q ?? ""} />;
}

export default function AdminInstitutionsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading institutions...</div>}>
      <InstitutionsLoader searchParams={searchParams} />
    </Suspense>
  );
}
