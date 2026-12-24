import type { Metadata } from "next";
import ResearcherSettingsClient from "@/components/researcher/ResearcherSettingsClient";

export const metadata: Metadata = { title: "Settings | SEAD" };

export default function ResearcherSettingsPage() {
  return <ResearcherSettingsClient />;
}
