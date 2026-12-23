import type {
  EngagementPreference,
  ProjectType,
  WorkingMode,
} from "@/lib/research-config";

export interface UploadedDocumentMeta {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  category: "proposal" | "supporting";
  uploadedAt: string;
}

export interface ResearchInformation {
  background: string;
  motivation: string;
  objectives: string;
  researchQuestions: string;
  literatureReview: string;
  methodology: string;
  technologiesAndTools: string;
  technicalSkillsRequired: string;
  expectedOutcomes: string;
  references: string;
}

export interface CollaboratorPreferences {
  collaborationType: "Individual" | "Team";
  requiredCollaboratorsCount: number;
  collaboratorRolesOrDetails: string;
  preferredMentorExpertise: string;
  requiredTechnicalSkills: string;
  researchInterests: string;
  interdisciplinaryDomains: string[];
  requiresCoMentor: boolean;
  coMentorNotes: string;
  requiresIndustryAdvisor: boolean;
  industryAdvisorNotes: string;
}

export interface ProjectPreferences {
  expectedDuration: string;
  preferredStartDate: string;
  expectedCompletionDate: string;
  weeklyHours: number | null;
  workingMode: WorkingMode | "";
  engagementType: EngagementPreference | "";
  additionalRequirements: string;
}

export interface SubmissionDocuments {
  proposalPdf: UploadedDocumentMeta | null;
  supportingFiles: UploadedDocumentMeta[];
}

export type SubmissionStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected";

export interface ResearchSubmissionData {
  id?: string;
  referenceId?: string | null;
  projectTitle: string;
  researchDomain: string;
  problemStatement: string;
  proposedSolution: string;
  expectedImpact: string;
  projectType: ProjectType | "";
  researchInformation: ResearchInformation;
  documents: SubmissionDocuments;
  collaboratorPreferences: CollaboratorPreferences;
  projectPreferences: ProjectPreferences;
  currentStep: number;
  status: SubmissionStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
  submittedAt?: string | null;
}

export interface ResearchSubmissionSummary {
  id: string;
  referenceId: string | null;
  projectTitle: string;
  researchDomain: string;
  projectType: string;
  status: SubmissionStatus;
  currentStep: number;
  proposalFileName: string | null;
  supportingCount: number;
  updatedAt: string | null;
  submittedAt: string | null;
}

export function createEmptySubmissionDraft(): ResearchSubmissionData {
  return {
    projectTitle: "",
    researchDomain: "",
    problemStatement: "",
    proposedSolution: "",
    expectedImpact: "",
    projectType: "Research Project",
    researchInformation: {
      background: "",
      motivation: "",
      objectives: "",
      researchQuestions: "",
      literatureReview: "",
      methodology: "",
      technologiesAndTools: "",
      technicalSkillsRequired: "",
      expectedOutcomes: "",
      references: "",
    },
    documents: {
      proposalPdf: null,
      supportingFiles: [],
    },
    collaboratorPreferences: {
      collaborationType: "Individual",
      requiredCollaboratorsCount: 1,
      collaboratorRolesOrDetails: "",
      preferredMentorExpertise: "",
      requiredTechnicalSkills: "",
      researchInterests: "",
      interdisciplinaryDomains: [],
      requiresCoMentor: false,
      coMentorNotes: "",
      requiresIndustryAdvisor: false,
      industryAdvisorNotes: "",
    },
    projectPreferences: {
      expectedDuration: "",
      preferredStartDate: "",
      expectedCompletionDate: "",
      weeklyHours: null,
      workingMode: "",
      engagementType: "",
      additionalRequirements: "",
    },
    currentStep: 1,
    status: "draft",
    createdAt: null,
    updatedAt: null,
    submittedAt: null,
  };
}
