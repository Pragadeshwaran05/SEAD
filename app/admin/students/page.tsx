import type { Metadata } from "next";
import AdminUsersManagerClient from "@/components/admin/AdminUsersManagerClient";

export const metadata: Metadata = { title: "Student Management | SEAD Admin" };

export default function AdminStudentsPage() {
  return (
    <AdminUsersManagerClient
      title="Student Management"
      subtitle="Oversee student accounts, proposals, and team collaboration records."
      fixedRole="student"
    />
  );
}
