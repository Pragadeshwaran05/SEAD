import { NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import { FIELD_LIMITS } from "@/lib/research-config";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import {
  getLatestStudentDraft,
  getStudentSubmissionsList,
  saveStudentDraft,
  verifyStudentOwnedFiles,
} from "@/lib/research-submissions";
import type { ResearchSubmissionData } from "@/lib/research-types";

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const draftId = searchParams.get("draftId");

    const [domains, draft, submissions] = await Promise.all([
      getConfiguredResearchDomains(),
      getLatestStudentDraft(auth.student.id, draftId),
      getStudentSubmissionsList(auth.student.id),
    ]);

    return NextResponse.json({
      success: true,
      domains,
      draft,
      submissions,
    });
  } catch (error) {
    console.error("GET research-submissions error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load research submissions." },
      { status: 500 }
    );
  }
}

async function handleSaveDraft(request: Request) {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Partial<ResearchSubmissionData>;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid draft payload." },
        { status: 400 }
      );
    }

    // Enforce hard length bounds even for drafts
    if (
      typeof body.problemStatement === "string" &&
      body.problemStatement.trim().length > FIELD_LIMITS.problemStatement
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Problem statement cannot exceed ${FIELD_LIMITS.problemStatement} characters.`,
        },
        { status: 400 }
      );
    }
    if (
      typeof body.proposedSolution === "string" &&
      body.proposedSolution.trim().length > FIELD_LIMITS.proposedSolution
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Proposed solution cannot exceed ${FIELD_LIMITS.proposedSolution} characters.`,
        },
        { status: 400 }
      );
    }
    if (
      typeof body.expectedImpact === "string" &&
      body.expectedImpact.trim().length > FIELD_LIMITS.expectedImpact
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Expected impact cannot exceed ${FIELD_LIMITS.expectedImpact} characters.`,
        },
        { status: 400 }
      );
    }

    const submissionInput = body as ResearchSubmissionData;
    const filesValid = await verifyStudentOwnedFiles(
      auth.student.id,
      submissionInput.documents ?? { proposalPdf: null, supportingFiles: [] }
    );
    if (!filesValid) {
      return NextResponse.json(
        {
          success: false,
          message: "One or more attached files could not be verified.",
        },
        { status: 403 }
      );
    }

    const savedDraft = await saveStudentDraft(auth.student.id, submissionInput);

    return NextResponse.json({
      success: true,
      message: "Draft saved to your SEAD workspace.",
      draft: savedDraft,
    });
  } catch (error) {
    console.error("Save draft error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save research draft." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return handleSaveDraft(request);
}

export async function PATCH(request: Request) {
  return handleSaveDraft(request);
}
