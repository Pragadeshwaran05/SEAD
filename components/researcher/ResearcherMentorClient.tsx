"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, Loader2, Send, UserCheck } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate } from "@/lib/researcher-ui-utils";
import type { MentorCommunicationData } from "@/lib/researcher-types";

export default function ResearcherMentorClient() {
  const [data, setData] = useState<MentorCommunicationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [meetingTime, setMeetingTime] = useState("10:00");
  const [meetingAgenda, setMeetingAgenda] = useState("");
  const [meetingMode, setMeetingMode] = useState<"Online" | "In Person">("Online");
  const [notice, setNotice] = useState<string | null>(null);

  const loadMentor = useCallback(async () => {
    const res = await fetch("/api/researcher/mentor", { cache: "no-store" });
    const json = await res.json();
    if (res.ok && json.success) setData(json.data as MentorCommunicationData);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/researcher/mentor", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => { if (active && json.success) setData(json.data as MentorCommunicationData); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    const res = await fetch("/api/researcher/mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "message", content: messageText.trim() }),
    });
    if (res.ok) {
      setMessageText("");
      setNotice("Message sent.");
      void loadMentor();
    }
  }

  async function scheduleMeeting(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/researcher/mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "schedule_meeting",
        title: meetingTitle,
        date: meetingDate,
        time: meetingTime,
        agenda: meetingAgenda,
        mode: meetingMode,
      }),
    });
    if (res.ok) {
      setMeetingTitle(""); setMeetingDate(""); setMeetingAgenda("");
      setNotice("Research discussion scheduled.");
      void loadMentor();
    }
  }

  return (
    <>
      <ResearcherTopHeader title="Mentor Communication" subtitle="Connect with your assigned mentor, exchange messages, and schedule discussions." />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {notice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={16} /> {notice}
          </div>
        )}

        {loading || !data ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading mentor workspace...</div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E4EFEC] text-[#087F83]"><UserCheck size={22} /></div>
                  {data.assignedMentor ? (
                    <div>
                      <h2 className="text-base font-extrabold text-[#202B2F]">{data.assignedMentor.fullName}</h2>
                      <p className="text-xs text-[#536166]">{data.assignedMentor.email}{data.assignedMentor.institution ? ` · ${data.assignedMentor.institution}` : ""}</p>
                    </div>
                  ) : (
                    <div>
                      <h2 className="text-base font-bold text-[#202B2F]">Mentor assignment pending</h2>
                      <p className="text-xs text-[#536166]">You can still record notes and schedule discussions here for your assigned mentor.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-[#202B2F]">Communication History</h2>
                <div className="max-h-80 space-y-2.5 overflow-y-auto rounded-xl bg-[#F8F6F0] p-4">
                  {data.messages.length === 0 ? (
                    <p className="text-center text-xs text-[#536166]">No messages yet.</p>
                  ) : data.messages.map((m) => (
                    <div key={m.id} className="rounded-xl bg-white p-3 text-xs shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#087F83]">{m.senderName}</span>
                        <span className="text-[11px] text-[#7A8A90]">{formatShortDate(m.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[#202B2F]">{m.content}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendMessage} className="mt-3 flex gap-2">
                  <input value={messageText} onChange={(e) => setMessageText(e.target.value)} placeholder="Write a message to your mentor..." className="h-10 flex-1 rounded-xl border border-[#DCE5E2] px-3.5 text-sm outline-none focus:border-[#087F83]" />
                  <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#087F83] px-4 text-xs font-bold text-white">
                    <Send size={14} /> Send
                  </button>
                </form>
              </div>
            </section>

            <section className="space-y-5 lg:col-span-5">
              <form onSubmit={scheduleMeeting} className="space-y-3 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#202B2F]"><Calendar size={17} className="text-[#E5A52E]" /> Schedule Discussion</h2>
                <input required value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} placeholder="Discussion Title *" className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <input required type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm" />
                  <input type="time" value={meetingTime} onChange={(e) => setMeetingTime(e.target.value)} className="rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm" />
                </div>
                <select value={meetingMode} onChange={(e) => setMeetingMode(e.target.value as "Online" | "In Person")} className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm">
                  <option>Online</option>
                  <option>In Person</option>
                </select>
                <textarea rows={2} value={meetingAgenda} onChange={(e) => setMeetingAgenda(e.target.value)} placeholder="Agenda / Notes" className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm" />
                <button type="submit" className="w-full rounded-xl bg-[#E5A52E] py-2.5 text-sm font-bold text-[#202B2F]">Schedule Meeting</button>
              </form>

              <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-[#202B2F]">Scheduled Meetings ({data.meetings.length})</h3>
                {data.meetings.length === 0 ? (
                  <p className="mt-2 text-xs text-[#536166]">No meetings scheduled.</p>
                ) : (
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {data.meetings.map((mt) => (
                      <li key={mt.id} className="rounded-xl bg-[#F8F6F0] p-3">
                        <p className="font-bold text-[#202B2F]">{mt.title}</p>
                        <p className="text-[#536166]">{mt.date} · {mt.time} ({mt.mode})</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
