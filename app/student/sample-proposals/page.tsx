import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, FilePlus2 } from "lucide-react";
import clientPromise from "@/lib/mongodb";
import { requireStudentForPage } from "@/lib/student-auth";
import { getStudentHeaderNotifications } from "@/lib/research-submissions";
import StudentTopHeader from "@/components/student/StudentTopHeader";

export const metadata: Metadata = {
  title: "Sample Proposals & Structure Guide | SEAD",
  description:
    "Review research proposal structure templates and guidelines on SEAD.",
};

const PROPOSAL_BLUEPRINTS = [
  {
    title: "Applied Engineering / Prototype Proposal",
    sections: [
      "Problem Statement: Quantify the operational bottleneck or hardware/software failure mode.",
      "Proposed Solution: Outline system architecture, sensors/models, and validation testbed.",
      "Expected Impact: Define measurable accuracy, latency, cost, or sustainability gains.",
    ],
  },
  {
    title: "Empirical / Data Science Investigation",
    sections: [
      "Research Questions: State testable hypotheses and baseline benchmarks.",
      "Methodology: Detail dataset sources, feature engineering, cross-validation, and ablations.",
      "Expected Outcomes: Reproducible codebase, benchmark report, or publishable manuscript.",
    ],
  },
  {
    title: "Systematic Survey & Comparative Analysis",
    sections: [
      "Literature Review: Define inclusion/exclusion criteria and taxonomy dimensions.",
      "Synthesis Framework: Compare prior work across performance, assumptions, and open gaps.",
      "Expected Outcomes: Structured comparative matrix and actionable future research roadmap.",
    ],
  },
] as const;

async function SampleProposalsLoader() {
  const auth = await requireStudentForPage();
  if (!auth.authorized) return null;

  const client = await clientPromise;
  const db = client.db("sead");
  const cols = await db
    .listCollections({ name: "sample_proposals" }, { nameOnly: true })
    .toArray();

  const dbSamples =
    cols.length > 0
      ? await db
          .collection("sample_proposals")
          .find({ isPublished: { $ne: false } })
          .limit(6)
          .toArray()
      : [];

  const notifSummary = await getStudentHeaderNotifications(auth.student.id);

  return (
    <>
      <StudentTopHeader
        title="Sample Proposals"
        subtitle="Explore research proposal structure blueprints before submitting your own."
        notifications={notifSummary.notifications}
        unreadCount={notifSummary.unreadCount}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/student/submit-research"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#087F83] hover:underline"
          >
            <ArrowLeft size={16} />
            <span>Back to Submit Research</span>
          </Link>
          <Link
            href="/student/submit-research"
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#06676A]"
          >
            <FilePlus2 size={16} />
            <span>Start Writing Proposal</span>
          </Link>
        </div>

        {dbSamples.length > 0 && (
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-[#202B2F]">
              Published Reference Proposals
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {dbSamples.map((sample) => (
                <article
                  key={sample._id.toString()}
                  className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/60 p-4"
                >
                  <p className="text-xs font-bold text-[#087F83]">
                    {typeof sample.domain === "string"
                      ? sample.domain
                      : "Research"}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[#202B2F]">
                    {typeof sample.title === "string"
                      ? sample.title
                      : "Reference Proposal"}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#536166]">
                    {typeof sample.summary === "string" ? sample.summary : ""}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#EDF2F0] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E4EFEC] text-[#087F83]">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#202B2F]">
                SEAD Proposal Structure Blueprints
              </h2>
              <p className="text-xs text-[#536166]">
                Use these structural checklists to organize your Step 1–Step 3
                proposal content
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PROPOSAL_BLUEPRINTS.map((bp) => (
              <article
                key={bp.title}
                className="flex flex-col rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/70 p-4"
              >
                <h3 className="text-sm font-extrabold text-[#202B2F]">
                  {bp.title}
                </h3>
                <ul className="mt-3 flex-1 space-y-2.5">
                  {bp.sections.map((line) => (
                    <li
                      key={line}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#536166]"
                    >
                      <CheckCircle2
                        size={14}
                        className="mt-0.5 shrink-0 text-[#087F83]"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export default function SampleProposalsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 p-8">
          <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
        </div>
      }
    >
      <SampleProposalsLoader />
    </Suspense>
  );
}
