import {
  DURATION_OPTIONS,
  ENGAGEMENT_PREFERENCES,
  FIELD_LIMITS,
  PROJECT_TYPES,
  WORKING_MODES,
} from "@/lib/research-config";
import type { ResearchSubmissionData } from "@/lib/research-types";

export type StepErrors = Record<string, string>;

export function validateStep1(
  data: ResearchSubmissionData,
  allowedDomains: readonly string[]
): StepErrors {
  const errors: StepErrors = {};
  const title = data.projectTitle.trim();
  const domain = data.researchDomain.trim();
  const problem = data.problemStatement.trim();
  const solution = data.proposedSolution.trim();
  const impact = data.expectedImpact.trim();

  if (!title) {
    errors.projectTitle = "Project title is required.";
  } else if (title.length < 5) {
    errors.projectTitle = "Project title must be at least 5 characters.";
  } else if (title.length > FIELD_LIMITS.projectTitle) {
    errors.projectTitle = `Project title cannot exceed ${FIELD_LIMITS.projectTitle} characters.`;
  }

  if (!domain) {
    errors.researchDomain = "Please select a research domain.";
  } else if (allowedDomains.length > 0 && !allowedDomains.includes(domain)) {
    errors.researchDomain = "Please select a valid research domain.";
  }

  if (!problem) {
    errors.problemStatement = "Problem statement is required.";
  } else if (problem.length > FIELD_LIMITS.problemStatement) {
    errors.problemStatement = `Problem statement cannot exceed ${FIELD_LIMITS.problemStatement} characters.`;
  }

  if (!solution) {
    errors.proposedSolution = "Proposed solution is required.";
  } else if (solution.length > FIELD_LIMITS.proposedSolution) {
    errors.proposedSolution = `Proposed solution cannot exceed ${FIELD_LIMITS.proposedSolution} characters.`;
  }

  if (!impact) {
    errors.expectedImpact = "Expected impact and benefits are required.";
  } else if (impact.length > FIELD_LIMITS.expectedImpact) {
    errors.expectedImpact = `Expected impact cannot exceed ${FIELD_LIMITS.expectedImpact} characters.`;
  }

  if (
    !data.projectType ||
    !(PROJECT_TYPES as readonly string[]).includes(data.projectType)
  ) {
    errors.projectType = "Please select a project type.";
  }

  return errors;
}

export function validateStep2(data: ResearchSubmissionData): StepErrors {
  const errors: StepErrors = {};
  const info = data.researchInformation;

  if (!info.background.trim()) {
    errors.background = "Research background is required.";
  } else if (info.background.trim().length > FIELD_LIMITS.researchText) {
    errors.background = `Research background cannot exceed ${FIELD_LIMITS.researchText} characters.`;
  }

  if (!info.motivation.trim()) {
    errors.motivation = "Research motivation is required.";
  } else if (info.motivation.trim().length > FIELD_LIMITS.researchText) {
    errors.motivation = `Research motivation cannot exceed ${FIELD_LIMITS.researchText} characters.`;
  }

  if (!info.objectives.trim()) {
    errors.objectives = "Research objectives are required.";
  } else if (info.objectives.trim().length > FIELD_LIMITS.researchText) {
    errors.objectives = `Research objectives cannot exceed ${FIELD_LIMITS.researchText} characters.`;
  }

  if (!info.researchQuestions.trim()) {
    errors.researchQuestions = "Please state at least one research question.";
  }

  if (!info.literatureReview.trim()) {
    errors.literatureReview = "Literature review summary is required.";
  }

  if (!info.methodology.trim()) {
    errors.methodology = "Proposed methodology is required.";
  }

  if (!info.technologiesAndTools.trim()) {
    errors.technologiesAndTools =
      "Specify the technologies and tools you plan to use.";
  }

  if (!info.technicalSkillsRequired.trim()) {
    errors.technicalSkillsRequired = "Specify required technical skills.";
  }

  if (!info.expectedOutcomes.trim()) {
    errors.expectedOutcomes = "Expected research outcomes are required.";
  }

  if (info.references.trim().length > FIELD_LIMITS.references) {
    errors.references = `References cannot exceed ${FIELD_LIMITS.references} characters.`;
  }

  return errors;
}

export function validateStep3(data: ResearchSubmissionData): StepErrors {
  const errors: StepErrors = {};
  if (!data.documents.proposalPdf || !data.documents.proposalPdf.fileId) {
    errors.proposalPdf =
      "Uploading a Research Proposal PDF is mandatory before proceeding to final submission.";
  }
  return errors;
}

export function validateStep4(data: ResearchSubmissionData): StepErrors {
  const errors: StepErrors = {};
  const collab = data.collaboratorPreferences;

  if (
    collab.collaborationType !== "Individual" &&
    collab.collaborationType !== "Team"
  ) {
    errors.collaborationType = "Select Individual or Team research.";
  }

  if (collab.collaborationType === "Team") {
    if (
      !Number.isFinite(collab.requiredCollaboratorsCount) ||
      collab.requiredCollaboratorsCount < 1 ||
      collab.requiredCollaboratorsCount > 15
    ) {
      errors.requiredCollaboratorsCount =
        "Enter between 1 and 15 required student collaborators.";
    }
  }

  if (!collab.preferredMentorExpertise.trim()) {
    errors.preferredMentorExpertise =
      "Specify preferred mentor expertise for SEAD mentor matching.";
  }

  if (!collab.requiredTechnicalSkills.trim()) {
    errors.requiredTechnicalSkills =
      "List the technical skills needed for this project.";
  }

  if (!collab.researchInterests.trim()) {
    errors.researchInterests = "Describe your primary research interests.";
  }

  return errors;
}

export function validateStep5(data: ResearchSubmissionData): StepErrors {
  const errors: StepErrors = {};
  const prefs = data.projectPreferences;

  if (
    !prefs.expectedDuration ||
    !(DURATION_OPTIONS as readonly string[]).includes(prefs.expectedDuration)
  ) {
    errors.expectedDuration = "Select expected project duration.";
  }

  if (!prefs.preferredStartDate) {
    errors.preferredStartDate = "Select a preferred start date.";
  }

  if (!prefs.expectedCompletionDate) {
    errors.expectedCompletionDate = "Select an expected completion date.";
  }

  if (prefs.preferredStartDate && prefs.expectedCompletionDate) {
    const start = new Date(prefs.preferredStartDate);
    const end = new Date(prefs.expectedCompletionDate);
    if (Number.isNaN(start.getTime())) {
      errors.preferredStartDate = "Enter a valid start date.";
    }
    if (Number.isNaN(end.getTime())) {
      errors.expectedCompletionDate = "Enter a valid completion date.";
    }
    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(end.getTime()) &&
      end <= start
    ) {
      errors.expectedCompletionDate =
        "Expected completion date must be after the preferred start date.";
    }
  }

  if (
    prefs.weeklyHours === null ||
    !Number.isFinite(prefs.weeklyHours) ||
    prefs.weeklyHours < 1 ||
    prefs.weeklyHours > 80
  ) {
    errors.weeklyHours = "Enter weekly availability between 1 and 80 hours.";
  }

  if (
    !prefs.workingMode ||
    !(WORKING_MODES as readonly string[]).includes(prefs.workingMode)
  ) {
    errors.workingMode = "Select Online, Offline, or Hybrid mode.";
  }

  if (
    !prefs.engagementType ||
    !(ENGAGEMENT_PREFERENCES as readonly string[]).includes(
      prefs.engagementType
    )
  ) {
    errors.engagementType =
      "Select Research Project, Internship, or Both.";
  }

  if (
    prefs.additionalRequirements.trim().length >
    FIELD_LIMITS.additionalRequirements
  ) {
    errors.additionalRequirements = `Additional requirements cannot exceed ${FIELD_LIMITS.additionalRequirements} characters.`;
  }

  return errors;
}

export function validateStep(
  step: number,
  data: ResearchSubmissionData,
  allowedDomains: readonly string[]
): StepErrors {
  switch (step) {
    case 1:
      return validateStep1(data, allowedDomains);
    case 2:
      return validateStep2(data);
    case 3:
      return validateStep3(data);
    case 4:
      return validateStep4(data);
    case 5:
      return validateStep5(data);
    default:
      return {};
  }
}

export function validateFullSubmission(
  data: ResearchSubmissionData,
  allowedDomains: readonly string[],
  confirmed: boolean
): { valid: boolean; firstInvalidStep: number | null; errors: StepErrors } {
  for (let step = 1; step <= 5; step++) {
    const stepErrors = validateStep(step, data, allowedDomains);
    if (Object.keys(stepErrors).length > 0) {
      return {
        valid: false,
        firstInvalidStep: step,
        errors: stepErrors,
      };
    }
  }

  if (!confirmed) {
    return {
      valid: false,
      firstInvalidStep: 6,
      errors: {
        confirmation:
          "Please confirm that all research details are accurate before submitting.",
      },
    };
  }

  return { valid: true, firstInvalidStep: null, errors: {} };
}

export function verifyFileMagicBytes(
  buffer: Buffer,
  extension: string
): boolean {
  const ext = extension.toLowerCase();
  if (ext === ".pdf") {
    return (
      buffer.length >= 5 &&
      buffer.subarray(0, 5).toString("ascii") === "%PDF-"
    );
  }
  if (ext === ".png") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (ext === ".docx" || ext === ".xlsx") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }
  if (ext === ".csv") {
    // Reject binary files containing NUL bytes
    return buffer.length > 0 && !buffer.includes(0x00);
  }
  return false;
}
