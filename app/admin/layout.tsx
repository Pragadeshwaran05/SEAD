import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireAdminForPage } from "@/lib/admin-auth";
import { AdminSidebarProvider } from "@/components/admin/AdminSidebarContext";
import { AdminUserProvider } from "@/components/admin/AdminUserContext";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin Workspace | SEAD",
  description:
    "SEAD Research & Internship Platform – Administrator Workspace for monitoring users, projects, submissions, and approvals.",
};

function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8F6F0] lg:pl-[272px] xl:pl-[305px]">
      <div className="fixed inset-y-0 left-0 hidden w-[272px] bg-[#202B2F] lg:block xl:w-[305px]" />
      <div className="border-b border-[#DCE5E2] bg-white px-6 py-4">
        <div className="h-7 w-52 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="mx-auto max-w-[1440px] space-y-6 p-6 lg:p-8">
        <div className="h-44 animate-pulse rounded-2xl bg-[#087F83]/20" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((idx) => (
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

async function AdminAuthGate({ children }: { children: ReactNode }) {
  const auth = await requireAdminForPage();

  if (!auth.authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F6F0] px-6 py-12 text-[#202B2F]">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
            <ShieldAlert size={28} />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#202B2F]">
            Administrator Access Only
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#536166]">
            Your signed-in account has the{" "}
            <span className="font-semibold text-[#202B2F]">{auth.role}</span>{" "}
            role. The SEAD Admin Workspace is restricted to authorized platform
            administrators.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={auth.role === "student" ? "/student/dashboard" : "/"}
              className="rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
            >
              {auth.role === "student" ? "Go to Student Portal" : "Back to Home"}
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-[#DCE5E2] bg-white px-5 py-2.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0]"
            >
              Switch Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <AdminSidebarProvider>
      <AdminUserProvider initialAdmin={auth.admin}>
        <div className="min-h-screen bg-[#F8F6F0] text-[#202B2F]">
          <AdminSidebar />
          <div className="flex min-h-screen flex-col lg:pl-[272px] xl:pl-[305px]">
            {children}
          </div>
        </div>
      </AdminUserProvider>
    </AdminSidebarProvider>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
