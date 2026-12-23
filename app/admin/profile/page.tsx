import type { Metadata } from "next";
import AdminProfileClient from "@/components/admin/AdminProfileClient";

export const metadata: Metadata = { title: "Admin Profile | SEAD Admin" };

export default function AdminProfilePage() {
  return <AdminProfileClient />;
}
