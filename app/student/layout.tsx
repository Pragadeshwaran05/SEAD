import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireStudentForPage } from "@/lib/student-auth";
import { StudentSidebarProvider } from "@/components/student/StudentSidebarContext";
import { StudentUserProvider } from "@/components/student/StudentUserContext";
import StudentSidebar from "@/components/student/StudentSidebar";

export const instant = false;

export const metadata: Metadata = {
  title: "Student Portal | SEAD",
  description:
    "SEAD Research & Internship Collaboration Platform – Student Workspace",
};

function StudentShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8F6F0] lg:pl-[256px]">
      <div className="fixed inset-y-0 left-0 hidden w-[256px] bg-[#202B2F] lg:block" />
      <div className="border-b border-[#DCE5E2] bg-white px-6 py-4">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
        <div className="h-40 animate-pulse rounded-2xl bg-[#E4EFEC]" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-[#DCE5E2] bg-white"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

async function StudentAuthGate({ children }: { children: ReactNode }) {
  const auth = await requireStudentForPage();

  if (!auth.authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F6F0] px-6 py-12 text-[#202B2F]">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
            <ShieldAlert size={28} />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#202B2F]">
            Student Access Only
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#536166]">
            Your signed-in account has the{" "}
            <span className="font-semibold text-[#202B2F]">{auth.role}</span>{" "}
            role. The SEAD Student Portal is restricted to active student
            accounts.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className="rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
            >
              Sign in as Student
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-[#DCE5E2] bg-white px-5 py-2.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <StudentSidebarProvider>
      <StudentUserProvider student={auth.student}>
        <div className="min-h-screen bg-[#F8F6F0] text-[#202B2F]">
          <StudentSidebar />
          <div className="flex min-h-screen flex-col lg:pl-[256px]">
            {children}
          </div>
        </div>
      </StudentUserProvider>
    </StudentSidebarProvider>
  );
}

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<StudentShellSkeleton />}>
      <StudentAuthGate>{children}</StudentAuthGate>
    </Suspense>
  );
}
