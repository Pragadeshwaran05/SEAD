import type { Metadata } from "next";
import ResearcherProfileClient from "@/components/researcher/ResearcherProfileClient";

export const metadata: Metadata = { title: "My Profile | SEAD" };

export default function ResearcherProfilePage() {
  return <ResearcherProfileClient />;
}
