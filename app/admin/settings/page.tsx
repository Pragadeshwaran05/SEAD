import type { Metadata } from "next";
import AdminSettingsClient from "@/components/admin/AdminSettingsClient";

export const metadata: Metadata = { title: "System Settings | SEAD Admin" };

export default function AdminSettingsPage() {
  return <AdminSettingsClient />;
}
