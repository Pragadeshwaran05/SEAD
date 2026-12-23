"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Users,
  Video,
  X,
} from "lucide-react";
import type {
  MeetingStatus,
  SelectedTeamWorkspace,
  TeamMeetingItem,
} from "@/lib/team-types";
import { formatTeamDate } from "@/components/student/team-collaboration/team-ui-utils";

interface MeetingsCalendarTabProps {
  workspace: SelectedTeamWorkspace;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
  onOpenScheduleModal: () => void;
}

type CalendarView = "agenda" | "month" | "week";

export default function MeetingsCalendarTab({
  workspace,
  onWorkspaceUpdated,
  onOpenScheduleModal,
}: MeetingsCalendarTabProps) {
  const [view, setView] = useState<CalendarView>("agenda");
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [rescheduleTarget, setRescheduleTarget] =
    useState<TeamMeetingItem | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [updating, setUpdating] = useState(false);
  const [cutoffMs] = useState(() => Date.now() - 3600 * 1000);

  const upcomingMeetings = useMemo(
    () =>
      workspace.meetings.filter((m) => {
        if (m.status !== "Scheduled") return false;
        const dt = new Date(`${m.date}T${m.endTime || "23:59"}`);
        return Number.isNaN(dt.getTime()) || dt.getTime() >= cutoffMs;
      }),
    [workspace.meetings, cutoffMs]
  );

  const pastMeetings = useMemo(
    () =>
      workspace.meetings.filter((m) => !upcomingMeetings.some((u) => u.id === m.id)),
    [workspace.meetings, upcomingMeetings]
  );

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(month + 1).padStart(2, "0");
      const dStr = String(d).padStart(2, "0");
      cells.push({ day: d, iso: `${year}-${mStr}-${dStr}` });
    }
    return cells;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(cursorDate);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return {
        label: d.toLocaleDateString("en-US", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
        iso: `${y}-${m}-${day}`,
      };
    });
  }, [cursorDate]);

  async function updateMeetingStatus(meetingId: string, status: MeetingStatus) {
    setUpdating(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/meetings`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ meetingId, status }),
        }
      );
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      }
    } finally {
      setUpdating(false);
    }
  }

  async function handleReschedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setUpdating(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/meetings`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            meetingId: rescheduleTarget.id,
            date: newDate,
            startTime: newStart,
            endTime: newEnd,
            status: "Scheduled",
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
        setRescheduleTarget(null);
      }
    } finally {
      setUpdating(false);
    }
  }

  return (
    <section className="space-y-5">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#202B2F]">
            Meetings &amp; Calendar
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">
            Shared schedule for {workspace.team.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] p-1">
            {(["month", "week", "agenda"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition ${
                  view === mode
                    ? "bg-[#087F83] text-white"
                    : "text-[#536166] hover:text-[#202B2F]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenScheduleModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
          >
            <Plus size={14} />
            <span>Schedule Meeting</span>
          </button>
        </div>
      </div>

      {/* Month View */}
      {view === "month" && (
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#202B2F]">
              {cursorDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCursorDate(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                  )
                }
                aria-label="Previous month"
                className="rounded-lg border border-[#DCE5E2] p-1.5 hover:bg-[#F8F6F0]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCursorDate(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                  )
                }
                aria-label="Next month"
                className="rounded-lg border border-[#DCE5E2] p-1.5 hover:bg-[#F8F6F0]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-[#536166]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthDays.map((cell, idx) => {
              const dayMeetings = cell.iso
                ? workspace.meetings.filter((m) => m.date === cell.iso)
                : [];
              return (
                <div
                  key={idx}
                  className={`min-h-[78px] rounded-xl border p-2 text-xs ${
                    cell.day
                      ? "border-[#EDF2F0] bg-[#FFFEFA]"
                      : "border-transparent bg-transparent"
                  }`}
                >
                  {cell.day && (
                    <span className="font-bold text-[#202B2F]">{cell.day}</span>
                  )}
                  <div className="mt-1 space-y-1">
                    {dayMeetings.map((m) => (
                      <div
                        key={m.id}
                        className="truncate rounded bg-[#E4EFEC] px-1.5 py-0.5 text-[10px] font-bold text-[#087F83]"
                        title={`${m.title} (${m.startTime})`}
                      >
                        {m.startTime} {m.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === "week" && (
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#202B2F]">
              Week Overview
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCursorDate((d) => {
                    const n = new Date(d);
                    n.setDate(n.getDate() - 7);
                    return n;
                  })
                }
                aria-label="Previous week"
                className="rounded-lg border border-[#DCE5E2] p-1.5 hover:bg-[#F8F6F0]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCursorDate((d) => {
                    const n = new Date(d);
                    n.setDate(n.getDate() + 7);
                    return n;
                  })
                }
                aria-label="Next week"
                className="rounded-lg border border-[#DCE5E2] p-1.5 hover:bg-[#F8F6F0]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {weekDays.map((wd) => {
              const items = workspace.meetings.filter((m) => m.date === wd.iso);
              return (
                <div
                  key={wd.iso}
                  className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/60 p-3"
                >
                  <p className="text-xs font-extrabold text-[#202B2F]">
                    {wd.label}
                  </p>
                  <div className="mt-2 space-y-2">
                    {items.length === 0 ? (
                      <p className="text-[11px] text-[#8FA5AA]">No meetings</p>
                    ) : (
                      items.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-lg border border-[#B9DAD5] bg-white p-2 text-[11px]"
                        >
                          <p className="font-bold text-[#087F83]">{m.title}</p>
                          <p className="text-[#536166]">
                            {m.startTime} – {m.endTime}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agenda / Meeting Lists */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
          <h3 className="text-base font-extrabold text-[#202B2F]">
            Upcoming Meetings ({upcomingMeetings.length})
          </h3>

          {upcomingMeetings.length === 0 ? (
            <div className="py-10 text-center">
              <Calendar size={26} className="mx-auto text-[#087F83]" />
              <p className="mt-2.5 text-sm font-bold text-[#202B2F]">
                No upcoming meetings scheduled
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcomingMeetings.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-[#202B2F]">
                        {m.title}
                      </h4>
                      {m.agenda && (
                        <p className="mt-1 text-xs text-[#536166]">
                          Agenda: {m.agenda}
                        </p>
                      )}
                    </div>
                    <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">
                      {m.mode}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[#536166]">
                    <p className="flex items-center gap-2">
                      <Clock size={13} className="text-[#087F83]" />
                      <span>
                        {formatTeamDate(m.date)} • {m.startTime} – {m.endTime}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      {m.mode === "Online" ? (
                        <Video size={13} className="text-[#087F83]" />
                      ) : (
                        <MapPin size={13} className="text-[#087F83]" />
                      )}
                      <span>{m.location || m.mode}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users size={13} className="text-[#087F83]" />
                      <span>{m.participants.join(", ")}</span>
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E6ECEA] pt-3">
                    {m.mode === "Online" && m.meetingLink && (
                      <a
                        href={m.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#087F83] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#06676A]"
                      >
                        <Video size={13} />
                        <span>Join Meeting</span>
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => {
                        setRescheduleTarget(m);
                        setNewDate(m.date);
                        setNewStart(m.startTime);
                        setNewEnd(m.endTime);
                      }}
                      className="rounded-lg border border-[#DCE5E2] bg-white px-3 py-1.5 text-xs font-bold text-[#202B2F] hover:bg-[#F8F6F0]"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        void updateMeetingStatus(m.id, "Completed")
                      }
                      className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() =>
                        void updateMeetingStatus(m.id, "Cancelled")
                      }
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
          <h3 className="text-base font-extrabold text-[#202B2F]">
            Past &amp; Cancelled Meetings ({pastMeetings.length})
          </h3>

          {pastMeetings.length === 0 ? (
            <p className="mt-6 text-center text-xs text-[#536166]">
              Completed and past meetings will appear here.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pastMeetings.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-[#EDF2F0] bg-[#F8F6F0]/40 p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#202B2F]">{m.title}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[#536166]">
                    {formatTeamDate(m.date)} • {m.startTime} – {m.endTime}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h3 className="text-base font-extrabold text-[#202B2F]">
                Reschedule Meeting
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleReschedule} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Date</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="rounded-xl border border-[#DCE5E2] px-4 py-2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
