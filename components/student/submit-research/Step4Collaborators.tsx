"use client";

import { Info, Users } from "lucide-react";
import type { CollaboratorPreferences } from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step4Props {
  prefs: CollaboratorPreferences;
  domains: readonly string[];
  errors: StepErrors;
  onChange: (patch: Partial<CollaboratorPreferences>) => void;
}

export default function Step4Collaborators({
  prefs,
  domains,
  errors,
  onChange,
}: Step4Props) {
  function toggleInterdisciplinaryDomain(domain: string) {
    const exists = prefs.interdisciplinaryDomains.includes(domain);
    const next = exists
      ? prefs.interdisciplinaryDomains.filter((d) => d !== domain)
      : [...prefs.interdisciplinaryDomains, domain];
    onChange({ interdisciplinaryDomains: next });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#202B2F]">
          Step 4: Collaborators &amp; Mentor Preferences
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Specify team requirements and desired mentor expertise for SEAD
          matching.
        </p>
      </div>

      {/* Mentor matching security notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#B9DAD5] bg-[#E4EFEC]/70 px-4 py-3 text-xs leading-relaxed text-[#202B2F]">
        <Info size={17} className="mt-0.5 shrink-0 text-[#087F83]" />
        <p>
          Actual mentor and advisor assignments are reviewed and matched through
          the official SEAD mentor-matching workflow based on your requested
          expertise below.
        </p>
      </div>

      {/* Individual or Team */}
      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-[#202B2F]">
          Research Mode <span className="text-red-600">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(["Individual", "Team"] as const).map((mode) => {
            const selected = prefs.collaborationType === mode;
            return (
              <label
                key={mode}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-[#087F83] bg-[#E4EFEC] text-[#087F83]"
                    : "border-[#DCE5E2] bg-[#FFFEFA] text-[#202B2F] hover:border-[#087F83]/50"
                }`}
              >
                <input
                  type="radio"
                  name="collaborationType"
                  value={mode}
                  checked={selected}
                  onChange={() => onChange({ collaborationType: mode })}
                  className="h-4 w-4 accent-[#087F83]"
                />
                <Users size={16} />
                <span>{mode} Research</span>
              </label>
            );
          })}
        </div>
        {errors.collaborationType && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.collaborationType}
          </p>
        )}
      </fieldset>

      {prefs.collaborationType === "Team" && (
        <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/60 p-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="requiredCollaboratorsCount"
              className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
            >
              Required Student Collaborators{" "}
              <span className="text-red-600">*</span>
            </label>
            <input
              id="requiredCollaboratorsCount"
              type="number"
              min={1}
              max={15}
              value={prefs.requiredCollaboratorsCount}
              onChange={(e) =>
                onChange({
                  requiredCollaboratorsCount: Number(e.target.value) || 1,
                })
              }
              className="w-full rounded-xl border border-[#CBD6D3] bg-white px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83]"
            />
            {errors.requiredCollaboratorsCount && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {errors.requiredCollaboratorsCount}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="collaboratorRolesOrDetails"
              className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
            >
              Collaborator Roles / Teammate Details
            </label>
            <input
              id="collaboratorRolesOrDetails"
              type="text"
              value={prefs.collaboratorRolesOrDetails}
              onChange={(e) =>
                onChange({ collaboratorRolesOrDetails: e.target.value })
              }
              placeholder="e.g., 1 Data Engineer, 1 Frontend Developer"
              className="w-full rounded-xl border border-[#CBD6D3] bg-white px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83]"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="preferredMentorExpertise"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Preferred Mentor Expertise <span className="text-red-600">*</span>
          </label>
          <input
            id="preferredMentorExpertise"
            type="text"
            value={prefs.preferredMentorExpertise}
            onChange={(e) =>
              onChange({ preferredMentorExpertise: e.target.value })
            }
            placeholder="e.g., Deep Learning, Biomedical Signal Processing"
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.preferredMentorExpertise && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.preferredMentorExpertise}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="requiredTechnicalSkills"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Required Technical Skills <span className="text-red-600">*</span>
          </label>
          <input
            id="requiredTechnicalSkills"
            type="text"
            value={prefs.requiredTechnicalSkills}
            onChange={(e) =>
              onChange({ requiredTechnicalSkills: e.target.value })
            }
            placeholder="e.g., Python, Data Visualization, Literature Synthesis"
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.requiredTechnicalSkills && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.requiredTechnicalSkills}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="researchInterests"
          className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
        >
          Research Interests <span className="text-red-600">*</span>
        </label>
        <input
          id="researchInterests"
          type="text"
          value={prefs.researchInterests}
          onChange={(e) => onChange({ researchInterests: e.target.value })}
          placeholder="e.g., Explainable AI, Sustainable Precision Farming"
          className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.researchInterests && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.researchInterests}
          </p>
        )}
      </div>

      {/* Interdisciplinary Domains */}
      <div>
        <p className="mb-2 text-sm font-semibold text-[#202B2F]">
          Preferred Interdisciplinary Domains{" "}
          <span className="text-xs font-normal text-[#536166]">(Optional)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {domains.map((domain) => {
            const active = prefs.interdisciplinaryDomains.includes(domain);
            return (
              <button
                key={domain}
                type="button"
                aria-pressed={active}
                onClick={() => toggleInterdisciplinaryDomain(domain)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#087F83] bg-[#087F83] text-white"
                    : "border-[#DCE5E2] bg-white text-[#536166] hover:border-[#087F83] hover:text-[#087F83]"
                }`}
              >
                {domain}
              </button>
            );
          })}
        </div>
      </div>

      {/* Co-Mentor & Industry Advisor */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] p-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-[#202B2F]">
            <input
              type="checkbox"
              checked={prefs.requiresCoMentor}
              onChange={(e) =>
                onChange({ requiresCoMentor: e.target.checked })
              }
              className="h-4 w-4 accent-[#087F83]"
            />
            <span>Co-mentor Requirement</span>
          </label>
          {prefs.requiresCoMentor && (
            <input
              type="text"
              value={prefs.coMentorNotes}
              onChange={(e) => onChange({ coMentorNotes: e.target.value })}
              placeholder="Specify secondary domain expertise needed"
              aria-label="Co-mentor notes"
              className="mt-3 w-full rounded-lg border border-[#CBD6D3] bg-white px-3 py-2 text-xs text-[#202B2F] outline-none focus:border-[#087F83]"
            />
          )}
        </div>

        <div className="rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] p-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-[#202B2F]">
            <input
              type="checkbox"
              checked={prefs.requiresIndustryAdvisor}
              onChange={(e) =>
                onChange({ requiresIndustryAdvisor: e.target.checked })
              }
              className="h-4 w-4 accent-[#087F83]"
            />
            <span>Industry Advisor Requirement</span>
          </label>
          {prefs.requiresIndustryAdvisor && (
            <input
              type="text"
              value={prefs.industryAdvisorNotes}
              onChange={(e) =>
                onChange({ industryAdvisorNotes: e.target.value })
              }
              placeholder="Specify industry sector or practical focus"
              aria-label="Industry advisor notes"
              className="mt-3 w-full rounded-lg border border-[#CBD6D3] bg-white px-3 py-2 text-xs text-[#202B2F] outline-none focus:border-[#087F83]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
