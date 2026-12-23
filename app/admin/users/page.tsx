import { Suspense } from "react";
import type { Metadata } from "next";
import AdminUsersManagerClient from "@/components/admin/AdminUsersManagerClient";

export const metadata: Metadata = { title: "User Management | SEAD Admin" };

async function UsersLoader({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  return (
    <AdminUsersManagerClient
      title="User Management"
      subtitle="Manage all registered SEAD accounts, roles, and access statuses."
      initialQuery={sp.q ?? ""}
    />
  );
}

export default function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#536166]">Loading user management...</div>}>
      <UsersLoader searchParams={searchParams} />
    </Suspense>
  );
}
