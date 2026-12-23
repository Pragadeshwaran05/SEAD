import type { Metadata } from "next";
import AdminUsersManagerClient from "@/components/admin/AdminUsersManagerClient";

export const metadata: Metadata = { title: "Researcher Management | SEAD Admin" };

export default function AdminResearchersPage() {
  return (
    <AdminUsersManagerClient
      title="Researcher Management"
      subtitle="Oversee active researchers and research contributors on SEAD."
      fixedRole="researcher"
    />
  );
}
