"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Database, Download, FileText, Loader2, Save, Users } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatFileSize, formatShortDate, getResearcherStatusBadgeClass } from "@/lib/researcher-ui-utils";
import type { FileAttachmentMeta } from "@/lib/researcher-types";

interface ProjectDetailPayload {
  id: string;
  title: string;
  description: string;
  researchProblem: string;
  objectives: string;
  domain: string;
  keywords: string[];
  methodology: string;
  expectedOutcomes: string;
  startDate: string | null;
  expectedCompletionDate: string | null;
  status: string;
  progress: number;
  ownerName: string;
  mentorName: string | null;
  documents: FileAttachmentMeta[];
  collaborators: Array<{ id: string; fullName: string; email: string; role: string; institution: string | null }>;
  relatedPapers: Array<{ id: string; title: string; status: string; updatedAt: string | null }>;
  relatedDatasets: Array<{ id: string; title: string; category: string; visibility: string }>;
}

export default function ResearcherProjectDetailClient({ id }: { id: string }) {
  const [project, setProject] = useState<ProjectDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Active");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/researcher/projects/${id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.success || !data.project) return;
        const p = data.project as ProjectDetailPayload;
        setProject(p);
        setProgress(p.progress);
        setStatus(p.status);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleSaveProgress() {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/researcher/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ progress, status }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok && data.success) {
      setMessage("Project progress saved.");
      setProject((prev) => (prev ? { ...prev, progress, status } : prev));
    }
  }

  return (
    <>
      <ResearcherTopHeader title="Project Details" subtitle="Full research overview, milestones, collaborators, and linked resources." />
      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <Link href="/researcher/projects" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#087F83]">
          <ArrowLeft size={16} /> Back to My Research Projects
        </Link>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-20 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading project...
          </div>
        ) : !project ? (
          <div className="rounded-2xl border border-[#DCE5E2] bg-white p-12 text-center text-sm text-[#536166]">
            Project not found or you do not have access.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#E4EFEC] px-3 py-0.5 text-xs font-bold text-[#087F83]">{project.domain}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getResearcherStatusBadgeClass(project.status)}`}>{project.status}</span>
                </div>
                <h2 className="mt-3 text-2xl font-extrabold text-[#202B2F]">{project.title}</h2>
                <p className="mt-2 text-sm text-[#536166]">{project.description}</p>
                {project.keywords.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.keywords.map((k) => (
                      <span key={k} className="rounded-md bg-[#F8F6F0] px-2 py-0.5 text-xs text-[#536166]">#{k}</span>
                    ))}
                  </div>
                )}

                {project.researchProblem && (
                  <div className="mt-5">
                    <h3 className="text-xs font-bold uppercase text-[#087F83]">Research Problem</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-[#202B2F]">{project.researchProblem}</p>
                  </div>
                )}
                {project.objectives && (
                  <div className="mt-4">
                    <h3 className="text-xs font-bold uppercase text-[#087F83]">Objectives</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-[#202B2F]">{project.objectives}</p>
                  </div>
                )}
                {project.methodology && (
                  <div className="mt-4">
                    <h3 className="text-xs font-bold uppercase text-[#087F83]">Methodology</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-[#202B2F]">{project.methodology}</p>
                  </div>
                )}
                {project.expectedOutcomes && (
                  <div className="mt-4">
                    <h3 className="text-xs font-bold uppercase text-[#087F83]">Expected Outcomes</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-[#202B2F]">{project.expectedOutcomes}</p>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-[#202B2F]">Supporting Documents</h3>
                {project.documents.length === 0 ? (
                  <p className="mt-2 text-xs text-[#536166]">No supporting documents attached.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {project.documents.map((doc) => (
                      <li key={doc.fileId} className="flex items-center justify-between rounded-xl bg-[#F8F6F0] px-4 py-3 text-xs">
                        <span className="truncate font-semibold text-[#202B2F]">{doc.fileName} ({formatFileSize(doc.fileSize)})</span>
                        <a href={`/api/researcher/files/${doc.fileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#087F83]">
                          <Download size={14} /> Open
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <aside className="space-y-5 lg:col-span-4">
              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-[#202B2F]">Progress &amp; Status</h3>
                {message && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={14} /> {message}
                  </p>
                )}
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="flex justify-between text-xs font-semibold text-[#536166]">
                      <span>Completion</span>
                      <span className="text-[#087F83]">{progress}%</span>
                    </label>
                    <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="mt-1 w-full accent-[#087F83]" />
                  </div>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm outline-none focus:border-[#087F83]">
                    {["Draft", "Active", "Ongoing", "Under Review", "Completed", "Archived"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button type="button" onClick={handleSaveProgress} disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F83] py-2.5 text-xs font-bold text-white hover:bg-[#06676A]">
                    <Save size={14} /> {saving ? "Saving..." : "Update Progress"}
                  </button>
                </div>
                <div className="mt-4 space-y-1 border-t border-[#EDF2F0] pt-3 text-xs text-[#536166]">
                  <p><strong>Start:</strong> {formatShortDate(project.startDate)}</p>
                  <p><strong>Target Completion:</strong> {formatShortDate(project.expectedCompletionDate)}</p>
                  <p><strong>Mentor:</strong> {project.mentorName || "Pending assignment"}</p>
                </div>
              </section>

              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#202B2F]"><Users size={15} className="text-[#087F83]" /> Collaborators ({project.collaborators.length})</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {project.collaborators.map((c) => (
                    <li key={c.id} className="rounded-lg bg-[#F8F6F0] px-3 py-2">
                      <p className="font-bold text-[#202B2F]">{c.fullName}</p>
                      <p className="text-[#536166]">{c.email}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#202B2F]"><FileText size={15} className="text-[#087F83]" /> Related Papers ({project.relatedPapers.length})</h3>
                {project.relatedPapers.length === 0 ? <p className="mt-2 text-xs text-[#536166]">None linked yet.</p> : (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {project.relatedPapers.map((p) => <li key={p.id} className="truncate font-semibold text-[#202B2F]">• {p.title} ({p.status})</li>)}
                  </ul>
                )}
                <h3 className="mt-4 flex items-center gap-2 text-sm font-bold text-[#202B2F]"><Database size={15} className="text-[#E5A52E]" /> Related Datasets ({project.relatedDatasets.length})</h3>
                {project.relatedDatasets.length === 0 ? <p className="mt-2 text-xs text-[#536166]">None linked yet.</p> : (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {project.relatedDatasets.map((d) => <li key={d.id} className="truncate font-semibold text-[#202B2F]">• {d.title} ({d.visibility})</li>)}
                  </ul>
                )}
              </section>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
