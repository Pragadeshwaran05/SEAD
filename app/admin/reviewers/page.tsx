import type { Metadata } from "next";
import AdminReviewersClient from "@/components/admin/AdminReviewersClient";

export const metadata: Metadata = { title: "Reviewer Management | SEAD Admin" };

export default function AdminReviewersPage() {
  return <AdminReviewersClient />;
}
