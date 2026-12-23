import { Suspense } from "react";
import type { Metadata } from "next";
import AdminSubmissionsClient from "@/components/admin/AdminSubmissionsClient";

export const metadata: Metadata = {
  title: "Submission & Approval Management | SEAD Admin",
};

async function SubmissionsLoader({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  return <AdminSubmissionsClient initialStatus={sp.status ?? "pending"} />;
}

export default function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading submissions...</div>}>
      <SubmissionsLoader searchParams={searchParams} />
    </Suspense>
  );
}
