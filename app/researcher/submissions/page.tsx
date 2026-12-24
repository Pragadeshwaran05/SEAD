import type { Metadata } from "next";
import ResearcherSubmissionsClient from "@/components/researcher/ResearcherSubmissionsClient";

export const metadata: Metadata = { title: "Research Submissions | SEAD" };

export default function ResearcherSubmissionsPage() {
  return <ResearcherSubmissionsClient />;
}
