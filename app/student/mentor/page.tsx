import { Suspense } from "react";
import type { Metadata } from "next";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireStudentForPage } from "@/lib/student-auth";
import { getConfiguredResearchDomains } from "@/lib/research-domains";
import { getStudentHeaderNotifications } from "@/lib/research-submissions";
import StudentMentorClient, {
  type AssignedMentorInfo,
  type MentorInquiryItem,
} from "@/components/student/StudentMentorClient";

export const metadata: Metadata = {
  title: "My Mentor | SEAD",
  description:
    "View your assigned mentors or request pre-submission proposal guidance on SEAD.",
};

async function MentorLoader() {
  const auth = await requireStudentForPage();
  if (!auth.authorized) return null;

  const client = await clientPromise;
  const db = client.db("sead");
  const candidates = ObjectId.isValid(auth.student.id)
    ? [new ObjectId(auth.student.id), auth.student.id]
    : [auth.student.id];

  const [domains, notifSummary, assignmentDocs, inquiryDocs] =
    await Promise.all([
      getConfiguredResearchDomains(),
      getStudentHeaderNotifications(auth.student.id),
      db
        .collection("mentor_assignments")
        .find({ studentId: { $in: candidates } })
        .sort({ assignedAt: -1, createdAt: -1 })
        .toArray(),
      db
        .collection("mentor_inquiries")
        .find({ studentId: { $in: candidates } })
        .sort({ createdAt: -1 })
        .limit(15)
        .toArray(),
    ]);

  const assignedMentors: AssignedMentorInfo[] = assignmentDocs.map((doc) => ({
    id: doc._id.toString(),
    mentorName:
      typeof doc.mentorName === "string"
        ? doc.mentorName
        : "Assigned Research Mentor",
    domain:
      typeof doc.domain === "string" ? doc.domain : "Research Mentorship",
    projectTitle:
      typeof doc.projectTitle === "string" ? doc.projectTitle : null,
    assignedAt:
      doc.assignedAt instanceof Date ? doc.assignedAt.toISOString() : null,
  }));

  const inquiries: MentorInquiryItem[] = inquiryDocs.map((doc) => ({
    id: doc._id.toString(),
    topic: typeof doc.topic === "string" ? doc.topic : "",
    domain: typeof doc.domain === "string" ? doc.domain : "General Research",
    message: typeof doc.message === "string" ? doc.message : "",
    status: typeof doc.status === "string" ? doc.status : "open",
    createdAt:
      doc.createdAt instanceof Date ? doc.createdAt.toISOString() : null,
  }));

  return (
    <StudentMentorClient
      assignedMentors={assignedMentors}
      initialInquiries={inquiries}
      domains={domains}
      notifications={notifSummary.notifications}
      unreadCount={notifSummary.unreadCount}
    />
  );
}

export default function StudentMentorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 p-8">
          <div className="h-64 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white" />
        </div>
      }
    >
      <MentorLoader />
    </Suspense>
  );
}
