"use client";

import { Edit3, FileText, Paperclip, ShieldCheck } from "lucide-react";
import type { ResearchSubmissionData } from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step6Props {
  data: ResearchSubmissionData;
  confirmed: boolean;
  errors: StepErrors;
  onConfirmChange: (checked: boolean) => void;
  onEditStep: (step: number) => void;
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-[#536166]">
        {label}
      </dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm text-[#202B2F]">
        {value || <span className="italic text-[#8FA5AA]">Not provided</span>}
      </dd>
    </div>
  );
}

export default function Step6ReviewSubmit({
  data,
  confirmed,
  errors,
  onConfirmChange,
  onEditStep,
}: Step6Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#202B2F]">
          Step 6: Review &amp; Submit
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Verify all project details, research methodology, documents, and
          preferences before final submission.
        </p>
      </div>

      {/* Section 1: Project Details */}
      <section className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4">
        <div className="flex items-center justify-between border-b border-[#E5ECE9] pb-2.5">
          <h3 className="text-sm font-extrabold text-[#202B2F]">
            1. Project Details
          </h3>
          <button
            type="button"
            onClick={() => onEditStep(1)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:underline"
          >
            <Edit3 size={13} /> Edit
          </button>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ReviewRow label="Project Title" value={data.projectTitle} />
          <ReviewRow label="Research Domain" value={data.researchDomain} />
          <ReviewRow label="Project Type" value={data.projectType} />
          <div className="sm:col-span-2">
            <ReviewRow label="Problem Statement" value={data.problemStatement} />
          </div>
          <div className="sm:col-span-2">
            <ReviewRow label="Proposed Solution" value={data.proposedSolution} />
          </div>
          <div className="sm:col-span-2">
            <ReviewRow label="Expected Impact" value={data.expectedImpact} />
          </div>
        </dl>
      </section>

      {/* Section 2: Research Information */}
      <section className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4">
        <div className="flex items-center justify-between border-b border-[#E5ECE9] pb-2.5">
          <h3 className="text-sm font-extrabold text-[#202B2F]">
            2. Research Information
          </h3>
          <button
            type="button"
            onClick={() => onEditStep(2)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:underline"
          >
            <Edit3 size={13} /> Edit
          </button>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ReviewRow
            label="Background"
            value={data.researchInformation.background}
          />
          <ReviewRow
            label="Motivation"
            value={data.researchInformation.motivation}
          />
          <ReviewRow
            label="Objectives"
            value={data.researchInformation.objectives}
          />
          <ReviewRow
            label="Research Questions"
            value={data.researchInformation.researchQuestions}
          />
          <div className="sm:col-span-2">
            <ReviewRow
              label="Literature Review"
              value={data.researchInformation.literatureReview}
            />
          </div>
          <div className="sm:col-span-2">
            <ReviewRow
              label="Methodology"
              value={data.researchInformation.methodology}
            />
          </div>
          <ReviewRow
            label="Technologies & Tools"
            value={data.researchInformation.technologiesAndTools}
          />
          <ReviewRow
            label="Technical Skills Required"
            value={data.researchInformation.technicalSkillsRequired}
          />
          <div className="sm:col-span-2">
            <ReviewRow
              label="Expected Outcomes"
              value={data.researchInformation.expectedOutcomes}
            />
          </div>
        </dl>
      </section>

      {/* Section 3: Documents */}
      <section className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4">
        <div className="flex items-center justify-between border-b border-[#E5ECE9] pb-2.5">
          <h3 className="text-sm font-extrabold text-[#202B2F]">
            3. Uploaded Documents
          </h3>
          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:underline"
          >
            <Edit3 size={13} /> Edit
          </button>
        </div>

        <div className="mt-3 space-y-2.5 text-sm">
          {data.documents.proposalPdf ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-[#DCE5E2]">
              <span className="flex items-center gap-2 font-semibold text-[#202B2F]">
                <FileText size={16} className="text-[#087F83]" />
                {data.documents.proposalPdf.fileName}
              </span>
              <a
                href={`/api/student/research-submissions/files/${data.documents.proposalPdf.fileId}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-[#087F83] hover:underline"
              >
                View PDF
              </a>
            </div>
          ) : (
            <p className="text-xs font-semibold text-red-600">
              Research Proposal PDF is missing.
            </p>
          )}

          {data.documents.supportingFiles.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#536166]">
                Supporting Documents ({data.documents.supportingFiles.length})
              </p>
              {data.documents.supportingFiles.map((file) => (
                <div
                  key={file.fileId}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-xs ring-1 ring-[#DCE5E2]"
                >
                  <span className="flex items-center gap-2 font-medium text-[#202B2F]">
                    <Paperclip size={14} className="text-[#536166]" />
                    {file.fileName}
                  </span>
                  <a
                    href={`/api/student/research-submissions/files/${file.fileId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#087F83] hover:underline"
                  >
                    Open
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 4 & 5: Collaborators & Preferences */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4">
          <div className="flex items-center justify-between border-b border-[#E5ECE9] pb-2.5">
            <h3 className="text-sm font-extrabold text-[#202B2F]">
              4. Collaborators
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(4)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:underline"
            >
              <Edit3 size={13} /> Edit
            </button>
          </div>
          <dl className="mt-3 space-y-2.5">
            <ReviewRow
              label="Mode"
              value={
                data.collaboratorPreferences.collaborationType === "Team"
                  ? `Team (${data.collaboratorPreferences.requiredCollaboratorsCount} collaborators)`
                  : "Individual"
              }
            />
            <ReviewRow
              label="Preferred Mentor Expertise"
              value={data.collaboratorPreferences.preferredMentorExpertise}
            />
            <ReviewRow
              label="Required Skills"
              value={data.collaboratorPreferences.requiredTechnicalSkills}
            />
            <ReviewRow
              label="Co-Mentor / Industry Advisor"
              value={`${
                data.collaboratorPreferences.requiresCoMentor
                  ? "Co-mentor requested"
                  : "No co-mentor"
              } • ${
                data.collaboratorPreferences.requiresIndustryAdvisor
                  ? "Industry advisor requested"
                  : "No industry advisor"
              }`}
            />
          </dl>
        </section>

        <section className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/50 p-4">
          <div className="flex items-center justify-between border-b border-[#E5ECE9] pb-2.5">
            <h3 className="text-sm font-extrabold text-[#202B2F]">
              5. Project Preferences
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(5)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#087F83] hover:underline"
            >
              <Edit3 size={13} /> Edit
            </button>
          </div>
          <dl className="mt-3 space-y-2.5">
            <ReviewRow
              label="Duration & Weekly Hours"
              value={`${data.projectPreferences.expectedDuration || "—"} (${
                data.projectPreferences.weeklyHours ?? "—"
              } hrs/week)`}
            />
            <ReviewRow
              label="Timeline"
              value={`${data.projectPreferences.preferredStartDate || "—"} to ${
                data.projectPreferences.expectedCompletionDate || "—"
              }`}
            />
            <ReviewRow
              label="Working Mode"
              value={data.projectPreferences.workingMode}
            />
            <ReviewRow
              label="Opportunity Preference"
              value={data.projectPreferences.engagementType}
            />
          </dl>
        </section>
      </div>

      {/* Confirmation */}
      <div className="rounded-2xl border border-[#B9DAD5] bg-[#E4EFEC]/60 p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onConfirmChange(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#087F83]"
          />
          <span className="text-sm leading-relaxed text-[#202B2F]">
            <strong className="inline-flex items-center gap-1.5 font-bold text-[#087F83]">
              <ShieldCheck size={16} /> Submission Declaration:
            </strong>{" "}
            I confirm that the information and uploaded proposal documents are
            accurate, original, and ready for SEAD review and mentor matching.
          </span>
        </label>
        {errors.confirmation && (
          <p role="alert" className="mt-2 text-xs font-semibold text-red-600">
            {errors.confirmation}
          </p>
        )}
      </div>
    </div>
  );
}
