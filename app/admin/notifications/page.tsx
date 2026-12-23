import type { Metadata } from "next";
import AdminNotificationsClient from "@/components/admin/AdminNotificationsClient";

export const metadata: Metadata = { title: "Notifications | SEAD Admin" };

export default function AdminNotificationsPage() {
  return <AdminNotificationsClient />;
}
