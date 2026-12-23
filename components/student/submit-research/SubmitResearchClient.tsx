"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Save,
  Send,
} from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import Step1ProjectDetails from "@/components/student/submit-research/Step1ProjectDetails";
import Step2ResearchInfo from "@/components/student/submit-research/Step2ResearchInfo";
import Step3DocumentUploads from "@/components/student/submit-research/Step3DocumentUploads";
import Step4Collaborators from "@/components/student/submit-research/Step4Collaborators";
import Step5ProjectPreferences from "@/components/student/submit-research/Step5ProjectPreferences";
import Step6ReviewSubmit from "@/components/student/submit-research/Step6ReviewSubmit";
import {
  createEmptySubmissionDraft,
  type ResearchSubmissionData,
} from "@/lib/research-types";
import {
  validateFullSubmission,
  validateStep,
  type StepErrors,
} from "@/lib/research-validation";
import type { NotificationItem } from "@/lib/student-types";

interface SubmitResearchClientProps {
  initialDraft: ResearchSubmissionData | null;
  domains: string[];
  notifications: NotificationItem[];
  unreadCount: number;
}

const NEXT_STEP_LABELS: Record<number, string> = {
  1: "Next: Research Information",
  2: "Next: Document Uploads",
  3: "Next: Collaborators",
  4: "Next: Project Preferences",
  5: "Next: Review & Submit",
};

export default function SubmitResearchClient({
  initialDraft,
  domains,
  notifications,
  unreadCount,
}: SubmitResearchClientProps) {
  const router = useRouter();
  const formTopRef = useRef<HTMLDivElement | null>(null);

  const [formData, setFormData] = useState<ResearchSubmissionData>(
    () => initialDraft ?? createEmptySubmissionDraft()
  );
  const [currentStep, setCurrentStep] = useState<number>(
    () => initialDraft?.currentStep ?? 1
  );

  const [errors, setErrors] = useState<StepErrors>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftStatusMsg, setDraftStatusMsg] = useState<string | null>(() =>
    initialDraft?.updatedAt
      ? `Draft loaded (${new Date(initialDraft.updatedAt).toLocaleDateString(
          "en-US",
          {
            month: "short",
            day: "numeric",
          }
        )})`
      : null
  );

  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] =
    useState<ResearchSubmissionData | null>(null);

  const activeDraftId = useMemo(() => formData.id ?? null, [formData.id]);

  function scrollToFormTop() {
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearErrorKeys(keys: string[]) {
    setErrors((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const k of keys) {
        if (k in next) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }

  async function persistDraft(
    stepToSave: number,
    overrideData?: ResearchSubmissionData
  ): Promise<ResearchSubmissionData | null> {
    setSavingDraft(true);
    setBannerError(null);
    try {
      const payload: ResearchSubmissionData = {
        ...(overrideData ?? formData),
        currentStep: stepToSave,
      };
      const response = await fetch("/api/student/research-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok || !json.success || !json.draft) {
        setBannerError(json.message || "Unable to save draft.");
        return null;
      }
      const saved = json.draft as ResearchSubmissionData;
      setFormData(saved);
      const timeStr = new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setDraftStatusMsg(`Draft saved at ${timeStr}`);
      return saved;
    } catch {
      setBannerError("Network error while saving your draft.");
      return null;
    } finally {
      setSavingDraft(false);
    }
  }

  async function ensureDraftId(): Promise<string | null> {
    if (activeDraftId) return activeDraftId;
    const saved = await persistDraft(currentStep);
    return saved?.id ?? null;
  }

  function handleStepSelect(step: number) {
    setErrors({});
    setBannerError(null);
    setCurrentStep(step);
    scrollToFormTop();
  }

  function handleNext() {
    const stepErrors = validateStep(currentStep, formData, domains);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      setBannerError(
        "Please fix the highlighted fields before moving to the next step."
      );
      scrollToFormTop();
      return;
    }

    setErrors({});
    setBannerError(null);
    setCurrentStep((prev) => Math.min(6, prev + 1));
    scrollToFormTop();
  }

  function handlePrevious() {
    setErrors({});
    setBannerError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
    scrollToFormTop();
  }

  async function handleFinalSubmit() {
    const check = validateFullSubmission(formData, domains, confirmed);
    if (!check.valid) {
      setErrors(check.errors);
      if (check.firstInvalidStep && check.firstInvalidStep !== currentStep) {
        setCurrentStep(check.firstInvalidStep);
      }
      setBannerError(
        "Please review and complete all required fields before submitting."
      );
      scrollToFormTop();
      return;
    }

    setSubmitting(true);
    setBannerError(null);
    try {
      const response = await fetch("/api/student/research-submissions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission: formData,
          confirmed,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success || !json.submission) {
        if (json.errors) setErrors(json.errors);
        if (typeof json.firstInvalidStep === "number") {
          setCurrentStep(json.firstInvalidStep);
        }
        setBannerError(
          json.message || "Unable to submit research proposal."
        );
        scrollToFormTop();
        return;
      }

      const submitted = json.submission as ResearchSubmissionData;
      setSubmittedResult(submitted);
      setTimeout(() => {
        router.push("/student/projects");
        router.refresh();
      }, 2400);
    } catch {
      setBannerError("Network error while submitting your research proposal.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedResult) {
    return (
      <>
        <StudentTopHeader
          title="Submit Research"
          subtitle="Propose your research idea, define the problem and find the right mentors and collaborators."
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <div className="w-full rounded-[18px] border border-[#B9DAD5] bg-white p-8 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
              <CheckCircle2 size={34} />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#087F83]">
              Submission Received
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#202B2F]">
              Research Proposal Submitted
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#536166]">
              Your proposal{" "}
              <strong className="text-[#202B2F]">
                {submittedResult.projectTitle}
              </strong>{" "}
              has been recorded with status{" "}
              <span className="font-semibold text-[#087F83]">submitted</span>{" "}
              and queued for SEAD mentor matching.
            </p>

            <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] px-6 py-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#536166]">
                Submission Reference ID
              </span>
              <span className="mt-1 font-mono text-lg font-extrabold text-[#202B2F]">
                {submittedResult.referenceId}
              </span>
            </div>

            <p className="mt-4 text-xs text-[#536166]">
              Redirecting to My Projects...
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/student/projects"
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
              >
                <span>View My Projects &amp; Submissions</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/student/dashboard"
                className="rounded-xl border border-[#DCE5E2] bg-white px-5 py-2.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0]"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <StudentTopHeader
        title="Submit Research"
        subtitle="Propose your research idea, define the problem and find the right mentors and collaborators."
        notifications={notifications}
        unreadCount={unreadCount}
      />

      <main className="w-full flex-1 px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
        <div ref={formTopRef}>
          <section
            aria-label="Research proposal form"
            className="w-full rounded-[18px] border border-[#DCE5E2] bg-white p-6 shadow-sm sm:p-8"
          >
            {bannerError && (
              <div
                role="alert"
                className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
              >
                <AlertCircle size={17} className="shrink-0" />
                <span>{bannerError}</span>
              </div>
            )}

            {currentStep === 1 && (
              <Step1ProjectDetails
                data={formData}
                domains={domains}
                errors={errors}
                onChange={(patch) => {
                  setFormData((prev) => ({ ...prev, ...patch }));
                  clearErrorKeys(Object.keys(patch));
                }}
              />
            )}

            {currentStep === 2 && (
              <Step2ResearchInfo
                info={formData.researchInformation}
                errors={errors}
                onChange={(patch) => {
                  setFormData((prev) => ({
                    ...prev,
                    researchInformation: {
                      ...prev.researchInformation,
                      ...patch,
                    },
                  }));
                  clearErrorKeys(Object.keys(patch));
                }}
              />
            )}

            {currentStep === 3 && (
              <Step3DocumentUploads
                submissionId={formData.id}
                documents={formData.documents}
                errors={errors}
                onDocumentsChange={(docs) => {
                  setFormData((prev) => ({ ...prev, documents: docs }));
                  clearErrorKeys(["proposalPdf"]);
                }}
                onEnsureDraftId={ensureDraftId}
              />
            )}

            {currentStep === 4 && (
              <Step4Collaborators
                prefs={formData.collaboratorPreferences}
                domains={domains}
                errors={errors}
                onChange={(patch) => {
                  setFormData((prev) => ({
                    ...prev,
                    collaboratorPreferences: {
                      ...prev.collaboratorPreferences,
                      ...patch,
                    },
                  }));
                  clearErrorKeys(Object.keys(patch));
                }}
              />
            )}

            {currentStep === 5 && (
              <Step5ProjectPreferences
                prefs={formData.projectPreferences}
                errors={errors}
                onChange={(patch) => {
                  setFormData((prev) => ({
                    ...prev,
                    projectPreferences: {
                      ...prev.projectPreferences,
                      ...patch,
                    },
                  }));
                  clearErrorKeys(Object.keys(patch));
                }}
              />
            )}

            {currentStep === 6 && (
              <Step6ReviewSubmit
                data={formData}
                confirmed={confirmed}
                errors={errors}
                onConfirmChange={(val) => {
                  setConfirmed(val);
                  clearErrorKeys(["confirmation"]);
                }}
                onEditStep={handleStepSelect}
              />
            )}

            {/* Form Footer */}
            <div className="mt-7 flex flex-col gap-3 border-t border-[#EDF2F0] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void persistDraft(currentStep)}
                  disabled={savingDraft || submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#087F83]/60 bg-white px-4 py-2.5 text-sm font-bold text-[#087F83] transition hover:bg-[#E4EFEC] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={16} />
                  <span>
                    {savingDraft ? "Saving Draft..." : "Save as Draft"}
                  </span>
                </button>

                {draftStatusMsg && (
                  <span
                    role="status"
                    className="text-xs font-medium text-[#536166]"
                  >
                    {draftStatusMsg}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevious}
                    disabled={submitting || savingDraft}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-4 py-2.5 text-sm font-bold text-[#202B2F] transition hover:bg-[#F8F6F0] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ArrowLeft size={16} />
                    <span>Previous</span>
                  </button>
                )}

                {currentStep < 6 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={savingDraft}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#06676A] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{NEXT_STEP_LABELS[currentStep] ?? "Next"}</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleFinalSubmit()}
                    disabled={submitting || savingDraft}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5A52E] px-6 py-2.5 text-sm font-extrabold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send size={16} />
                    <span>
                      {submitting
                        ? "Submitting Proposal..."
                        : "Submit Research Proposal"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
