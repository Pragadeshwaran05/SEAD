import type { Metadata } from "next";
import ResearcherMentorClient from "@/components/researcher/ResearcherMentorClient";

export const metadata: Metadata = { title: "Mentor Communication | SEAD" };

export default function ResearcherMentorPage() {
  return <ResearcherMentorClient />;
}
