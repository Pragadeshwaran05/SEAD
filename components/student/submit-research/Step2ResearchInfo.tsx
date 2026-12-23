"use client";

import { FIELD_LIMITS } from "@/lib/research-config";
import type { ResearchInformation } from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step2Props {
  info: ResearchInformation;
  errors: StepErrors;
  onChange: (patch: Partial<ResearchInformation>) => void;
}

export default function Step2ResearchInfo({
  info,
  errors,
  onChange,
}: Step2Props) {
  return (
    <div className="space-y-5">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#202B2F]">
          Step 2: Research Information
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Detail your background study, research objectives, methodology, and
          technical stack.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="background"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Research Background <span className="text-red-600">*</span>
          </label>
          <textarea
            id="background"
            rows={4}
            maxLength={FIELD_LIMITS.researchText}
            value={info.background}
            onChange={(e) => onChange({ background: e.target.value })}
            placeholder="Context and existing landscape related to your topic."
            className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.background && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.background}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="motivation"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Research Motivation <span className="text-red-600">*</span>
          </label>
          <textarea
            id="motivation"
            rows={4}
            maxLength={FIELD_LIMITS.researchText}
            value={info.motivation}
            onChange={(e) => onChange({ motivation: e.target.value })}
            placeholder="Why this problem matters and what drives this investigation."
            className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.motivation && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.motivation}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="objectives"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Research Objectives <span className="text-red-600">*</span>
          </label>
          <textarea
            id="objectives"
            rows={3}
            maxLength={FIELD_LIMITS.researchText}
            value={info.objectives}
            onChange={(e) => onChange({ objectives: e.target.value })}
            placeholder="List the specific, measurable goals of this research."
            className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.objectives && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.objectives}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="researchQuestions"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Research Questions <span className="text-red-600">*</span>
          </label>
          <textarea
            id="researchQuestions"
            rows={3}
            maxLength={FIELD_LIMITS.researchText}
            value={info.researchQuestions}
            onChange={(e) => onChange({ researchQuestions: e.target.value })}
            placeholder="Key hypotheses or questions this study seeks to answer."
            className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.researchQuestions && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.researchQuestions}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="literatureReview"
          className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
        >
          Literature Review Summary <span className="text-red-600">*</span>
        </label>
        <textarea
          id="literatureReview"
          rows={3}
          maxLength={FIELD_LIMITS.researchText}
          value={info.literatureReview}
          onChange={(e) => onChange({ literatureReview: e.target.value })}
          placeholder="Summarize key prior studies, benchmarks, or gaps found in existing literature."
          className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.literatureReview && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.literatureReview}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="methodology"
          className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
        >
          Proposed Methodology <span className="text-red-600">*</span>
        </label>
        <textarea
          id="methodology"
          rows={4}
          maxLength={FIELD_LIMITS.researchText}
          value={info.methodology}
          onChange={(e) => onChange({ methodology: e.target.value })}
          placeholder="Describe data collection, experimental setup, validation strategy, or engineering pipeline."
          className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.methodology && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.methodology}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="technologiesAndTools"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Technologies and Tools <span className="text-red-600">*</span>
          </label>
          <input
            id="technologiesAndTools"
            type="text"
            value={info.technologiesAndTools}
            onChange={(e) => onChange({ technologiesAndTools: e.target.value })}
            placeholder="e.g., Python, PyTorch, TensorFlow, MATLAB, React"
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.technologiesAndTools && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.technologiesAndTools}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="technicalSkillsRequired"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Technical Skills Required <span className="text-red-600">*</span>
          </label>
          <input
            id="technicalSkillsRequired"
            type="text"
            value={info.technicalSkillsRequired}
            onChange={(e) =>
              onChange({ technicalSkillsRequired: e.target.value })
            }
            placeholder="e.g., Computer Vision, Statistical Modeling, Embedded C"
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.technicalSkillsRequired && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.technicalSkillsRequired}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="expectedOutcomes"
          className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
        >
          Expected Research Outcomes <span className="text-red-600">*</span>
        </label>
        <textarea
          id="expectedOutcomes"
          rows={3}
          maxLength={FIELD_LIMITS.researchText}
          value={info.expectedOutcomes}
          onChange={(e) => onChange({ expectedOutcomes: e.target.value })}
          placeholder="Publications, datasets, working prototypes, patents, or measurable benchmarks."
          className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.expectedOutcomes && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.expectedOutcomes}
          </p>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="references"
            className="text-sm font-semibold text-[#202B2F]"
          >
            References <span className="text-xs font-normal text-[#536166]">(Optional)</span>
          </label>
          <span className="text-xs text-[#536166]">
            {info.references.length} / {FIELD_LIMITS.references}
          </span>
        </div>
        <textarea
          id="references"
          rows={3}
          maxLength={FIELD_LIMITS.references}
          value={info.references}
          onChange={(e) => onChange({ references: e.target.value })}
          placeholder="List key papers, DOIs, or technical links supporting your proposal."
          className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.references && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.references}
          </p>
        )}
      </div>
    </div>
  );
}
