import type { Metadata } from "next";
import ResearcherNotificationsClient from "@/components/researcher/ResearcherNotificationsClient";

export const metadata: Metadata = { title: "Notifications | SEAD" };

export default function ResearcherNotificationsPage() {
  return <ResearcherNotificationsClient />;
}
