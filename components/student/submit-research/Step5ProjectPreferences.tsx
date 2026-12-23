"use client";

import {
  DURATION_OPTIONS,
  ENGAGEMENT_PREFERENCES,
  FIELD_LIMITS,
  WORKING_MODES,
} from "@/lib/research-config";
import type { ProjectPreferences } from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step5Props {
  prefs: ProjectPreferences;
  errors: StepErrors;
  onChange: (patch: Partial<ProjectPreferences>) => void;
}

export default function Step5ProjectPreferences({
  prefs,
  errors,
  onChange,
}: Step5Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#202B2F]">
          Step 5: Project Preferences
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Set your expected timeline, weekly commitment, and collaboration mode.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="expectedDuration"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Expected Project Duration <span className="text-red-600">*</span>
          </label>
          <select
            id="expectedDuration"
            value={prefs.expectedDuration}
            onChange={(e) => onChange({ expectedDuration: e.target.value })}
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          >
            <option value="">Select duration</option>
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {errors.expectedDuration && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.expectedDuration}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="weeklyHours"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Weekly Time Availability (Hours){" "}
            <span className="text-red-600">*</span>
          </label>
          <input
            id="weeklyHours"
            type="number"
            min={1}
            max={80}
            value={prefs.weeklyHours ?? ""}
            onChange={(e) =>
              onChange({
                weeklyHours: e.target.value ? Number(e.target.value) : null,
              })
            }
            placeholder="e.g., 12"
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.weeklyHours && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.weeklyHours}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label
            htmlFor="preferredStartDate"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Preferred Start Date <span className="text-red-600">*</span>
          </label>
          <input
            id="preferredStartDate"
            type="date"
            value={prefs.preferredStartDate}
            onChange={(e) => onChange({ preferredStartDate: e.target.value })}
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.preferredStartDate && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.preferredStartDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="expectedCompletionDate"
            className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
          >
            Expected Completion Date <span className="text-red-600">*</span>
          </label>
          <input
            id="expectedCompletionDate"
            type="date"
            min={prefs.preferredStartDate || undefined}
            value={prefs.expectedCompletionDate}
            onChange={(e) =>
              onChange({ expectedCompletionDate: e.target.value })
            }
            className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
          />
          {errors.expectedCompletionDate && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              {errors.expectedCompletionDate}
            </p>
          )}
        </div>
      </div>

      {/* Working Mode */}
      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-[#202B2F]">
          Working Mode Preference <span className="text-red-600">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {WORKING_MODES.map((mode) => {
            const selected = prefs.workingMode === mode;
            return (
              <label
                key={mode}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-[#087F83] bg-[#E4EFEC] text-[#087F83]"
                    : "border-[#DCE5E2] bg-[#FFFEFA] text-[#202B2F] hover:border-[#087F83]/50"
                }`}
              >
                <input
                  type="radio"
                  name="workingMode"
                  value={mode}
                  checked={selected}
                  onChange={() => onChange({ workingMode: mode })}
                  className="h-4 w-4 accent-[#087F83]"
                />
                <span>{mode}</span>
              </label>
            );
          })}
        </div>
        {errors.workingMode && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.workingMode}
          </p>
        )}
      </fieldset>

      {/* Engagement Preference */}
      <fieldset>
        <legend className="mb-2.5 text-sm font-semibold text-[#202B2F]">
          Opportunity Preference <span className="text-red-600">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {ENGAGEMENT_PREFERENCES.map((type) => {
            const selected = prefs.engagementType === type;
            return (
              <label
                key={type}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? "border-[#087F83] bg-[#E4EFEC] text-[#087F83]"
                    : "border-[#DCE5E2] bg-[#FFFEFA] text-[#202B2F] hover:border-[#087F83]/50"
                }`}
              >
                <input
                  type="radio"
                  name="engagementType"
                  value={type}
                  checked={selected}
                  onChange={() => onChange({ engagementType: type })}
                  className="h-4 w-4 accent-[#087F83]"
                />
                <span>{type}</span>
              </label>
            );
          })}
        </div>
        {errors.engagementType && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.engagementType}
          </p>
        )}
      </fieldset>

      {/* Additional Requirements */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="additionalRequirements"
            className="text-sm font-semibold text-[#202B2F]"
          >
            Additional Requirements{" "}
            <span className="text-xs font-normal text-[#536166]">
              (Optional)
            </span>
          </label>
          <span className="text-xs text-[#536166]">
            {prefs.additionalRequirements.length} /{" "}
            {FIELD_LIMITS.additionalRequirements}
          </span>
        </div>
        <textarea
          id="additionalRequirements"
          rows={3}
          maxLength={FIELD_LIMITS.additionalRequirements}
          value={prefs.additionalRequirements}
          onChange={(e) => onChange({ additionalRequirements: e.target.value })}
          placeholder="Lab equipment, compute resources, dataset access, or institutional schedule constraints."
          className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
        />
        {errors.additionalRequirements && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
            {errors.additionalRequirements}
          </p>
        )}
      </div>
    </div>
  );
}
