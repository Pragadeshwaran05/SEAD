"use client";

import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";

interface StudentSectionPlaceholderProps {
  title: string;
  subtitle: string;
  description: string;
}

export default function StudentSectionPlaceholder({
  title,
  subtitle,
  description,
}: StudentSectionPlaceholderProps) {
  return (
    <>
      <StudentTopHeader title={title} subtitle={subtitle} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
            <Construction size={26} />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-[#202B2F]">
            {title}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#536166]">
            {description}
          </p>
          <div className="mt-6">
            <Link
              href="/student/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A]"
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
