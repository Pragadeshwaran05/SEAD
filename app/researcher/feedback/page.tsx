import type { Metadata } from "next";
import ResearcherFeedbackClient from "@/components/researcher/ResearcherFeedbackClient";

export const metadata: Metadata = { title: "Reviewer Feedback | SEAD" };

export default function ResearcherFeedbackPage() {
  return <ResearcherFeedbackClient />;
}
