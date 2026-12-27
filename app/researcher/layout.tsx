import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireResearcherForPage } from "@/lib/researcher-auth";
import { ResearcherSidebarProvider } from "@/components/researcher/ResearcherSidebarContext";
import { ResearcherUserProvider } from "@/components/researcher/ResearcherUserContext";
import ResearcherSidebar from "@/components/researcher/ResearcherSidebar";

export const instant = false;

export const metadata: Metadata = {
  title: "Researcher Workspace | SEAD",
  description:
    "SEAD Research & Innovation Platform – Manage research projects, collaborations, papers, publications, and datasets.",
};

function ResearcherShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8F6F0] lg:pl-[272px]">
      <div className="fixed inset-y-0 left-0 hidden w-[272px] bg-[#202B2F] lg:block" />
      <div className="border-b border-[#DCE5E2] bg-white px-6 py-4">
        <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E4EFEC]" />
      </div>
      <div className="p-6 lg:p-8">
        <div className="h-40 animate-pulse rounded-2xl bg-[#087F83]/15" />
      </div>
    </div>
  );
}

async function ResearcherAuthGate({ children }: { children: ReactNode }) {
  const auth = await requireResearcherForPage();

  if (!auth.authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F6F0] px-6 py-12 text-[#202B2F]">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
            <ShieldAlert size={28} />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#202B2F]">
            Researcher Access Only
          </h1>
          <p className="mt-2 text-sm text-[#536166]">
            Your signed-in account has the{" "}
            <strong className="text-[#202B2F]">{auth.role}</strong> role. The
            Researcher Workspace is restricted to authorized researcher accounts.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={
                auth.role === "admin"
                  ? "/admin/dashboard"
                  : auth.role === "student"
                  ? "/student/dashboard"
                  : "/"
              }
              className="rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#06676A]"
            >
              Return to My Workspace
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-[#DCE5E2] bg-white px-5 py-2.5 text-sm font-semibold text-[#202B2F]"
            >
              Switch Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <ResearcherSidebarProvider>
      <ResearcherUserProvider initialResearcher={auth.researcher}>
        <div className="min-h-screen bg-[#F8F6F0] text-[#202B2F]">
          <ResearcherSidebar />
          <div className="flex min-h-screen flex-col lg:pl-[272px]">
            {children}
          </div>
        </div>
      </ResearcherUserProvider>
    </ResearcherSidebarProvider>
  );
}

export default function ResearcherLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ResearcherShellSkeleton />}>
      <ResearcherAuthGate>{children}</ResearcherAuthGate>
    </Suspense>
  );
}
