"use client";

import { Check } from "lucide-react";
import {
  FIELD_LIMITS,
  PROJECT_TYPES,
  type ProjectType,
} from "@/lib/research-config";
import type { ResearchSubmissionData } from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step1Props {
  data: ResearchSubmissionData;
  domains: readonly string[];
  errors: StepErrors;
  onChange: (patch: Partial<ResearchSubmissionData>) => void;
}

export default function Step1ProjectDetails({
  data,
  domains,
  errors,
  onChange,
}: Step1Props) {
  return (
    <div className="space-y-5">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-xl font-extrabold tracking-tight text-[#202B2F]">
          Step 1: Project Details
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Provide the core overview of your research idea, problem focus, and
          intended impact.
        </p>
      </div>

      {/* Row 1: Project Title & Research Domain */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="projectTitle"
              className="text-sm font-semibold text-[#202B2F]"
            >
              Project Title <span className="text-red-600">*</span>
            </label>
            <span className="text-xs font-medium text-[#536166]">
              {data.projectTitle.length} / {FIELD_LIMITS.projectTitle}
            </span>
          </div>
          <input
            id="projectTitle"
            type="text"
            maxLength={FIELD_LIMITS.projectTitle}
            value={data.projectTitle}
            onChange={(e) => onChange({ projectTitle: e.target.value })}
            placeholder="e.g., AI-Assisted Crop Disease Early Detection"
            className="w-full rounded-xl border border-[#D4DFDC] bg-white px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition placeholder:text-[#7D8C90] focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.projectTitle && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {errors.projectTitle}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="researchDomain"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Research Domain <span className="text-red-600">*</span>
          </label>
          <select
            id="researchDomain"
            value={data.researchDomain}
            onChange={(e) => onChange({ researchDomain: e.target.value })}
            className="w-full rounded-xl border border-[#D4DFDC] bg-white px-3.5 py-2.5 text-sm font-medium text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          >
            <option value="">Select a research domain</option>
            {domains.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
          {errors.researchDomain && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {errors.researchDomain}
            </p>
          )}
        </div>
      </div>

      {/* Problem Statement */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="problemStatement"
            className="text-sm font-semibold text-[#202B2F]"
          >
            Problem Statement <span className="text-red-600">*</span>
          </label>
          <span
            className={`text-xs font-medium ${
              data.problemStatement.length > FIELD_LIMITS.problemStatement - 40
                ? "text-[#9A741F]"
                : "text-[#536166]"
            }`}
          >
            {data.problemStatement.length} / {FIELD_LIMITS.problemStatement}
          </span>
        </div>
        <textarea
          id="problemStatement"
          rows={3}
          maxLength={FIELD_LIMITS.problemStatement}
          value={data.problemStatement}
          onChange={(e) => onChange({ problemStatement: e.target.value })}
          placeholder="Clearly define the real-world gap, challenge, or research problem you aim to address."
          className="w-full resize-y rounded-xl border border-[#D4DFDC] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#202B2F] outline-none transition placeholder:text-[#7D8C90] focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.problemStatement && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.problemStatement}
          </p>
        )}
      </div>

      {/* Proposed Solution */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="proposedSolution"
            className="text-sm font-semibold text-[#202B2F]"
          >
            Proposed Solution <span className="text-red-600">*</span>
          </label>
          <span
            className={`text-xs font-medium ${
              data.proposedSolution.length > FIELD_LIMITS.proposedSolution - 40
                ? "text-[#9A741F]"
                : "text-[#536166]"
            }`}
          >
            {data.proposedSolution.length} / {FIELD_LIMITS.proposedSolution}
          </span>
        </div>
        <textarea
          id="proposedSolution"
          rows={3}
          maxLength={FIELD_LIMITS.proposedSolution}
          value={data.proposedSolution}
          onChange={(e) => onChange({ proposedSolution: e.target.value })}
          placeholder="Describe your proposed method, prototype, or analytical approach."
          className="w-full resize-y rounded-xl border border-[#D4DFDC] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#202B2F] outline-none transition placeholder:text-[#7D8C90] focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.proposedSolution && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.proposedSolution}
          </p>
        )}
      </div>

      {/* Expected Impact / Benefits */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="expectedImpact"
            className="text-sm font-semibold text-[#202B2F]"
          >
            Expected Impact / Benefits <span className="text-red-600">*</span>
          </label>
          <span
            className={`text-xs font-medium ${
              data.expectedImpact.length > FIELD_LIMITS.expectedImpact - 30
                ? "text-[#9A741F]"
                : "text-[#536166]"
            }`}
          >
            {data.expectedImpact.length} / {FIELD_LIMITS.expectedImpact}
          </span>
        </div>
        <textarea
          id="expectedImpact"
          rows={3}
          maxLength={FIELD_LIMITS.expectedImpact}
          value={data.expectedImpact}
          onChange={(e) => onChange({ expectedImpact: e.target.value })}
          placeholder="Mention the academic, social, industrial or technological impact of your research."
          className="w-full resize-y rounded-xl border border-[#D4DFDC] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#202B2F] outline-none transition placeholder:text-[#7D8C90] focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.expectedImpact && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.expectedImpact}
          </p>
        )}
      </div>

      {/* Project Type */}
      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-[#202B2F]">
          Project Type <span className="text-red-600">*</span>
        </legend>
        <div className="flex flex-wrap items-center gap-4 sm:gap-10 lg:gap-16">
          {PROJECT_TYPES.map((type: ProjectType) => {
            const selected = data.projectType === type;
            return (
              <label
                key={type}
                className={`inline-flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition focus-within:ring-2 focus-within:ring-[#087F83]/30 ${
                  selected
                    ? "bg-[#E4EFEC] font-bold text-[#087F83]"
                    : "bg-transparent font-medium text-[#202B2F] hover:bg-[#F8F6F0]"
                }`}
              >
                <input
                  type="radio"
                  name="projectType"
                  value={type}
                  checked={selected}
                  onChange={() => onChange({ projectType: type })}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition ${
                    selected
                      ? "bg-[#087F83] text-white"
                      : "border border-[#CBD6D3] bg-white"
                  }`}
                >
                  {selected && <Check size={12} strokeWidth={3} />}
                </span>
                <span>{type}</span>
              </label>
            );
          })}
        </div>
        {errors.projectType && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.projectType}
          </p>
        )}
      </fieldset>
    </div>
  );
}
