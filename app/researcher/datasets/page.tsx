import type { Metadata } from "next";
import ResearcherDatasetsClient from "@/components/researcher/ResearcherDatasetsClient";

export const metadata: Metadata = { title: "Dataset Management | SEAD" };

export default function ResearcherDatasetsPage() {
  return <ResearcherDatasetsClient />;
}
