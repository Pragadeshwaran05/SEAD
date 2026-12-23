"use client";

import { useMemo, useState } from "react";
import { Activity, Clock } from "lucide-react";
import type { SelectedTeamWorkspace } from "@/lib/team-types";
import {
  formatActivityTime,
  getActivityVisual,
} from "@/components/student/team-collaboration/team-ui-utils";

export default function TeamActivityTab({
  workspace,
}: {
  workspace: SelectedTeamWorkspace;
}) {
  const [filter, setFilter] = useState<string>("All");

  const filtered = useMemo(() => {
    if (filter === "All") return workspace.activities;
    if (filter === "Tasks") {
      return workspace.activities.filter((a) => a.type.startsWith("task_"));
    }
    if (filter === "Documents") {
      return workspace.activities.filter(
        (a) => a.type === "document_uploaded"
      );
    }
    if (filter === "Meetings") {
      return workspace.activities.filter((a) => a.type.startsWith("meeting_"));
    }
    if (filter === "Announcements") {
      return workspace.activities.filter(
        (a) => a.type === "announcement_posted"
      );
    }
    return workspace.activities;
  }, [workspace.activities, filter]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#202B2F]">
            Team Activity Log
          </h2>
          <p className="mt-0.5 text-xs text-[#536166]">
            Chronological audit trail of events for {workspace.team.name}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", "Tasks", "Documents", "Meetings", "Announcements"].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  filter === cat
                    ? "bg-[#087F83] text-white"
                    : "border border-[#DCE5E2] bg-white text-[#536166] hover:bg-[#F8F6F0]"
                }`}
              >
                {cat}
              </button>
            )
          )}
        </div>
      </div>

      {workspace.announcements.length > 0 &&
        (filter === "All" || filter === "Announcements") && (
          <div className="rounded-2xl border border-[#E5A52E]/40 bg-[#F8EBCF]/45 p-5">
            <h3 className="text-sm font-extrabold text-[#202B2F]">
              Latest Team Announcements
            </h3>
            <ul className="mt-3 space-y-2.5">
              {workspace.announcements.slice(0, 3).map((ann) => (
                <li
                  key={ann.id}
                  className="rounded-xl border border-[#E5A52E]/30 bg-white px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#202B2F]">
                      {ann.title}
                    </span>
                    <span className="text-[#536166]">
                      {ann.postedByName} • {formatActivityTime(ann.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#536166]">{ann.message}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

      <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <Activity size={26} className="mx-auto text-[#087F83]" />
            <p className="mt-3 text-sm font-bold text-[#202B2F]">
              No matching activity events
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EDF2F0]">
            {filtered.map((act) => {
              const visual = getActivityVisual(act.type);
              const Icon = visual.icon;
              return (
                <li
                  key={act.id}
                  className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${visual.bgClass}`}
                  >
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#202B2F]">
                        {act.title}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs text-[#536166]">
                        <Clock size={12} />
                        {formatActivityTime(act.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#536166]">
                      {act.description}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#087F83]">
                      By {act.actorName}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
