import type { Metadata } from "next";
import AdminUsersManagerClient from "@/components/admin/AdminUsersManagerClient";

export const metadata: Metadata = { title: "Faculty Management | SEAD Admin" };

export default function AdminFacultyPage() {
  return (
    <AdminUsersManagerClient
      title="Faculty Management"
      subtitle="Manage faculty members overseeing academic projects and research reviews."
      fixedRole="faculty"
    />
  );
}
