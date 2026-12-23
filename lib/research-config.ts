export const DEFAULT_RESEARCH_DOMAINS: readonly string[] = [
  "Artificial Intelligence",
  "Machine Learning",
  "Data Science",
  "Healthcare & Biotechnology",
  "Engineering & Technology",
  "Agriculture & Sustainability",
  "Cybersecurity",
  "Business & Management",
  "Renewable Energy & Climate",
  "IoT & Embedded Systems",
];

export const PROJECT_TYPES = [
  "Research Project",
  "Prototype / POC",
  "Survey / Analysis",
  "Other",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export const WORKING_MODES = ["Online", "Offline", "Hybrid"] as const;
export type WorkingMode = (typeof WORKING_MODES)[number];

export const ENGAGEMENT_PREFERENCES = [
  "Research Project",
  "Internship",
  "Both",
] as const;
export type EngagementPreference = (typeof ENGAGEMENT_PREFERENCES)[number];

export const DURATION_OPTIONS = [
  "1-2 Months",
  "3 Months",
  "6 Months",
  "1 Academic Year",
  "Flexible / Ongoing",
] as const;

export const FIELD_LIMITS = {
  projectTitle: 150,
  problemStatement: 500,
  proposedSolution: 500,
  expectedImpact: 300,
  researchText: 1500,
  references: 2000,
  additionalRequirements: 1000,
} as const;

export const PROPOSAL_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const SUPPORTING_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_SUPPORTING_FILES = 8;

export const SUPPORTING_FILE_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".csv",
  ".jpg",
  ".jpeg",
  ".png",
] as const;

export const SUPPORTING_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "image/jpeg",
  "image/png",
]);
