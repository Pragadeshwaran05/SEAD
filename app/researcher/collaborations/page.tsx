import type { Metadata } from "next";
import ResearcherCollaborationsClient from "@/components/researcher/ResearcherCollaborationsClient";

export const metadata: Metadata = { title: "Research Collaborations | SEAD" };

export default function ResearcherCollaborationsPage() {
  return <ResearcherCollaborationsClient />;
}
