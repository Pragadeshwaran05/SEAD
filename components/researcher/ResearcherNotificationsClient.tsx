"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Loader2 } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate } from "@/lib/researcher-ui-utils";
import type { ResearcherNotificationItem } from "@/lib/researcher-types";

export default function ResearcherNotificationsClient() {
  const [items, setItems] = useState<ResearcherNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (cat = category) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/researcher/notifications?category=${cat}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    let active = true;
    fetch(`/api/researcher/notifications?category=${category}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.success) return;
        setItems(data.items ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category]);

  async function markRead(id?: string) {
    const res = await fetch("/api/researcher/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAllRead: true }),
    });
    if (res.ok) void loadAll();
  }

  return (
    <>
      <ResearcherTopHeader title="Notifications" subtitle="Stay updated on collaborations, submissions, reviewer feedback, and deadlines." unreadCount={unreadCount} />
      <main className="mx-auto w-full max-w-[1100px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-1.5">
            {["all", "project", "submission", "collaboration", "mentor"].map((cat) => (
              <button key={cat} type="button" onClick={() => setCategory(cat)} className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${category === cat ? "bg-[#087F83] text-white" : "bg-[#F8F6F0] text-[#536166]"}`}>
                {cat}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button type="button" onClick={() => markRead()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-3.5 py-2 text-xs font-bold text-white">
              <CheckCheck size={14} /> Mark All Read
            </button>
          )}
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading...</div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center"><Bell size={28} className="mx-auto text-[#087F83]" /><p className="mt-2 font-bold">No notifications</p></div>
          ) : (
            <ul className="divide-y divide-[#EDF2F0]">
              {items.map((n) => (
                <li key={n.id} className={`flex flex-wrap items-center justify-between gap-3 p-5 ${!n.read ? "bg-[#E4EFEC]/35" : ""}`}>
                  <div>
                    <p className="text-sm font-bold text-[#202B2F]">{n.title}</p>
                    <p className="mt-0.5 text-xs text-[#536166]">{n.message}</p>
                    <p className="mt-1 text-[11px] text-[#7A8A90]">{formatShortDate(n.createdAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    {n.href && <Link href={n.href} className="rounded-lg border border-[#DCE5E2] px-3 py-1.5 text-xs font-bold text-[#087F83]">Open</Link>}
                    {!n.read && (
                      <button type="button" onClick={() => markRead(n.id)} className="inline-flex items-center gap-1 rounded-lg bg-[#F8F6F0] px-3 py-1.5 text-xs font-semibold">
                        <Check size={13} /> Read
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
