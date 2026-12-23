import { NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/student-auth";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import {
  submitStudentResearch,
  verifyStudentOwnedFiles,
} from "@/lib/research-submissions";
import { validateFullSubmission } from "@/lib/research-validation";
import type { ResearchSubmissionData } from "@/lib/research-types";

export async function POST(request: Request) {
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

    const body = (await request.json()) as {
      submission?: ResearchSubmissionData;
      confirmed?: boolean;
    };

    if (!body || !body.submission || typeof body.submission !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid submission payload." },
        { status: 400 }
      );
    }

    const allowedDomains = await getConfiguredResearchDomains();
    const validation = validateFullSubmission(
      body.submission,
      allowedDomains,
      body.confirmed === true
    );

    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please complete all required fields before submitting your proposal.",
          firstInvalidStep: validation.firstInvalidStep,
          errors: validation.errors,
        },
        { status: 400 }
      );
    }

    const filesOwned = await verifyStudentOwnedFiles(
      auth.student.id,
      body.submission.documents
    );
    if (!filesOwned) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Uploaded proposal or supporting documents could not be verified for your account.",
        },
        { status: 403 }
      );
    }

    const submitted = await submitStudentResearch(
      auth.student.id,
      body.submission
    );

    return NextResponse.json(
      {
        success: true,
        message: "Your research proposal has been submitted successfully.",
        submission: submitted,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Submit research error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to submit research proposal." },
      { status: 500 }
    );
  }
}
