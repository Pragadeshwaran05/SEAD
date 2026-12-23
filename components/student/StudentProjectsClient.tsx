"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FilePlus2,
  FileText,
  FolderKanban,
  Layers,
  UserCheck,
} from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import type { ResearchSubmissionSummary } from "@/lib/research-types";
import type { NotificationItem, OngoingProjectItem } from "@/lib/student-types";

interface StudentProjectsClientProps {
  submissions: ResearchSubmissionSummary[];
  projects: OngoingProjectItem[];
  notifications: NotificationItem[];
  unreadCount: number;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusStyles(status: string): string {
  const s = status.toLowerCase();
  if (s === "submitted" || s === "under_review") {
    return "border-[#B9DAD5] bg-[#E4EFEC] text-[#087F83]";
  }
  if (s === "approved" || s === "completed") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (s === "draft") {
    return "border-[#E5A52E]/50 bg-[#F8EBCF] text-[#76500D]";
  }
  return "border-[#DCE5E2] bg-[#F8F6F0] text-[#536166]";
}

export default function StudentProjectsClient({
  submissions,
  projects,
  notifications,
  unreadCount,
}: StudentProjectsClientProps) {
  return (
    <>
      <StudentTopHeader
        title="My Projects"
        subtitle="Track your submitted research proposals, saved drafts, and active projects."
        notifications={notifications}
        unreadCount={unreadCount}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#202B2F]">
              Research Proposals &amp; Drafts ({submissions.length})
            </h2>
            <p className="text-xs text-[#536166]">
              All drafts and submitted proposals saved to your SEAD account
            </p>
          </div>
          <Link
            href="/student/submit-research?new=1"
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#06676A]"
          >
            <FilePlus2 size={16} />
            <span>Submit New Research</span>
          </Link>
        </div>

        {/* Submissions Section */}
        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          {submissions.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
                <FileText size={26} />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#202B2F]">
                No research proposals yet
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#536166]">
                Start a new research proposal or save a draft to see your
                submissions tracked here.
              </p>
              <Link
                href="/student/submit-research"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-5 py-2.5 text-sm font-bold text-[#202B2F] transition hover:bg-[#F1B645]"
              >
                <span>Create Research Proposal</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {submissions.map((sub) => (
                <li
                  key={sub.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6ECEA] bg-[#F8F6F0]/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${statusStyles(
                          sub.status
                        )}`}
                      >
                        {sub.status.replace("_", " ")}
                      </span>
                      {sub.referenceId && (
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#202B2F] ring-1 ring-[#DCE5E2]">
                          {sub.referenceId}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#087F83]">
                        <Layers size={13} />
                        {sub.researchDomain}
                      </span>
                    </div>

                    <h3 className="truncate text-base font-extrabold text-[#202B2F]">
                      {sub.projectTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#536166]">
                      <span>{sub.projectType}</span>
                      {sub.proposalFileName && (
                        <span>• PDF: {sub.proposalFileName}</span>
                      )}
                      {sub.supportingCount > 0 && (
                        <span>
                          • {sub.supportingCount} supporting file(s)
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        {sub.submittedAt
                          ? `Submitted ${formatDate(sub.submittedAt)}`
                          : `Updated ${formatDate(sub.updatedAt)}`}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {sub.status === "draft" ? (
                      <Link
                        href={`/student/submit-research?draft=${sub.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#06676A]"
                      >
                        <span>Continue Draft (Step {sub.currentStep})</span>
                        <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <span className="inline-flex items-center rounded-xl border border-[#DCE5E2] bg-white px-3.5 py-2 text-xs font-semibold text-[#536166]">
                        Awaiting Mentor Review
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Active Projects Section */}
        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-[#202B2F]">
            Active Research Projects ({projects.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">
            Approved projects with assigned mentors and milestones
          </p>

          {projects.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-[#C9D6D2] bg-[#F8F6F0]/60 px-6 py-8 text-center">
              <FolderKanban
                size={24}
                className="mx-auto text-[#087F83]"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-sm font-bold text-[#202B2F]">
                No active projects yet
              </p>
              <p className="mt-1 text-xs text-[#536166]">
                Once a submitted research proposal is matched with a mentor and
                activated, it will appear in this section.
              </p>
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <li
                  key={project.id}
                  className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[#202B2F]">{project.title}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyles(
                        project.status
                      )}`}
                    >
                      {project.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#087F83]">
                    {project.domain}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#536166]">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck size={14} className="text-[#087F83]" />
                      {project.mentorName ?? "Pending assignment"}
                    </span>
                    <span>Updated {formatDate(project.updatedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
