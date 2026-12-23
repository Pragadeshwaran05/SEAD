"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Send, UserCheck } from "lucide-react";
import StudentTopHeader from "@/components/student/StudentTopHeader";
import type { NotificationItem } from "@/lib/student-types";

export interface AssignedMentorInfo {
  id: string;
  mentorName: string;
  domain: string;
  projectTitle: string | null;
  assignedAt: string | null;
}

export interface MentorInquiryItem {
  id: string;
  topic: string;
  domain: string;
  message: string;
  status: string;
  createdAt: string | null;
}

interface StudentMentorClientProps {
  assignedMentors: AssignedMentorInfo[];
  initialInquiries: MentorInquiryItem[];
  domains: string[];
  notifications: NotificationItem[];
  unreadCount: number;
}

export default function StudentMentorClient({
  assignedMentors,
  initialInquiries,
  domains,
  notifications,
  unreadCount,
}: StudentMentorClientProps) {
  const [inquiries, setInquiries] =
    useState<MentorInquiryItem[]>(initialInquiries);
  const [topic, setTopic] = useState("");
  const [domain, setDomain] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/student/mentor-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, domain, message }),
      });
      const json = await response.json();
      if (!response.ok || !json.success || !json.inquiry) {
        setError(json.message || "Unable to submit guidance request.");
        return;
      }

      setInquiries((prev) => [json.inquiry as MentorInquiryItem, ...prev]);
      setTopic("");
      setDomain("");
      setMessage("");
      setSuccessMsg(
        "Your guidance request has been saved and routed to SEAD mentor coordinators."
      );
    } catch {
      setError("Network error while sending guidance request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <StudentTopHeader
        title="My Mentor"
        subtitle="View your assigned research mentors or request proposal guidance."
        notifications={notifications}
        unreadCount={unreadCount}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Assigned Mentors */}
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-lg font-extrabold text-[#202B2F]">
              Assigned Mentors
            </h2>
            <p className="mt-0.5 text-xs text-[#536166]">
              Mentors matched with your research proposals
            </p>

            {assignedMentors.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#C9D6D2] bg-[#F8F6F0]/70 p-6 text-center">
                <UserCheck
                  size={26}
                  className="mx-auto text-[#087F83]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-bold text-[#202B2F]">
                  No mentor assigned yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#536166]">
                  Mentors are matched automatically after you submit a research
                  proposal. Use the guidance form to ask pre-submission
                  questions.
                </p>
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {assignedMentors.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/60 p-4"
                  >
                    <p className="text-sm font-extrabold text-[#202B2F]">
                      {m.mentorName}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#087F83]">
                      {m.domain}
                    </p>
                    {m.projectTitle && (
                      <p className="mt-1 text-xs text-[#536166]">
                        Project: {m.projectTitle}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Request Mentor Guidance Form */}
          <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center gap-2.5 border-b border-[#EDF2F0] pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E4EFEC] text-[#087F83]">
                <Mail size={18} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#202B2F]">
                  Request Mentor Guidance
                </h2>
                <p className="text-xs text-[#536166]">
                  Ask questions about scoping your research proposal or domain
                  selection
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guidance-topic"
                    className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
                  >
                    Topic <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="guidance-topic"
                    type="text"
                    required
                    minLength={3}
                    maxLength={150}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Methodology scope for ML proposal"
                    className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guidance-domain"
                    className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
                  >
                    Research Domain
                  </label>
                  <select
                    id="guidance-domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                  >
                    <option value="">General Research</option>
                    {domains.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="guidance-message"
                  className="mb-1.5 block text-sm font-semibold text-[#202B2F]"
                >
                  Question or Guidance Request{" "}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="guidance-message"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what feedback or direction you are seeking before submitting your proposal."
                  className="w-full resize-y rounded-xl border border-[#CBD6D3] bg-[#FFFEFA] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700"
                >
                  {error}
                </p>
              )}

              {successMsg && (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800"
                >
                  <CheckCircle2 size={15} />
                  <span>{successMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#06676A] disabled:opacity-60"
              >
                <Send size={16} />
                <span>
                  {submitting ? "Sending Request..." : "Send Guidance Request"}
                </span>
              </button>
            </form>

            {inquiries.length > 0 && (
              <div className="mt-6 border-t border-[#EDF2F0] pt-5">
                <h3 className="text-sm font-bold text-[#202B2F]">
                  Your Previous Guidance Requests
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {inquiries.map((inq) => (
                    <li
                      key={inq.id}
                      className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#202B2F]">
                          {inq.topic}
                        </span>
                        <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#087F83]">
                          {inq.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[#536166]">{inq.message}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
