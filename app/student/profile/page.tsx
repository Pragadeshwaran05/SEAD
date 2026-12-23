"use client";

import Link from "next/link";
import { ArrowLeft, Building2, Mail, Phone, ShieldCheck, UserCircle } from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import { useStudentUser } from "@/components/student/StudentUserContext";

export default function StudentProfilePage() {
  const student = useStudentUser();

  return (
    <>
      <StudentTopHeader
        title="My Profile"
        subtitle="View your registered SEAD student account information."
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          <div className="bg-[#202B2F] px-6 py-6 text-white sm:px-8">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#087F83] text-white ring-2 ring-[#E5A52E]">
                <UserCircle size={34} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold">{student.fullName}</h2>
                <p className="mt-0.5 text-sm text-[#A9BCBF]">
                  Registered Student Account
                </p>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#536166]">
                <Mail size={14} className="text-[#087F83]" />
                Email Address
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#202B2F]">
                {student.email}
              </dd>
            </div>

            <div className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#536166]">
                <Phone size={14} className="text-[#087F83]" />
                Phone Number
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#202B2F]">
                {student.phone ?? "Not provided"}
              </dd>
            </div>

            <div className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#536166]">
                <Building2 size={14} className="text-[#087F83]" />
                Institution
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[#202B2F]">
                {student.institution ?? "Not provided"}
              </dd>
            </div>

            <div className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#536166]">
                <ShieldCheck size={14} className="text-[#087F83]" />
                Account Role
              </dt>
              <dd className="mt-1.5 text-sm font-semibold capitalize text-[#202B2F]">
                {student.role}
              </dd>
            </div>
          </dl>

          <div className="border-t border-[#EDF2F0] px-6 py-4 sm:px-8">
            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#087F83] hover:text-[#06676A]"
            >
              <ArrowLeft size={16} />
              <span>Back to Student Dashboard</span>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
