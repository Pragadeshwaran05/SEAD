"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Loader2 } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminNotificationItem } from "@/lib/admin-types";

export default function AdminNotificationsClient() {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications?limit=50", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/notifications?limit=50", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.success) return;
        setItems(data.items ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function markOneRead(id: string) {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) loadNotifications();
  }

  async function markAllRead() {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) loadNotifications();
  }

  return (
    <>
      <AdminTopHeader
        title="Notifications"
        subtitle="Stay informed about registrations, submissions, reviews, and platform alerts."
        notifications={items}
        unreadCount={unreadCount}
      />
      <main className="mx-auto w-full max-w-[1100px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-[#202B2F]">
            All Alerts <span className="ml-2 rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-xs text-[#087F83]">{unreadCount} unread</span>
          </p>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F83] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
            >
              <CheckCheck size={15} /> Mark All Read
            </button>
          )}
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading notifications...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Bell size={28} className="text-[#087F83]" />
              <p className="mt-3 text-base font-bold">You are all caught up</p>
              <p className="mt-1 text-xs text-[#536166]">No notifications exist in the database right now.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EDF2F0]">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${
                    !n.read ? "bg-[#E4EFEC]/35" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!n.read && <span className="h-2 w-2 rounded-full bg-[#087F83]" />}
                      <p className="text-sm font-bold text-[#202B2F]">{n.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-[#536166]">{n.message}</p>
                    <p className="mt-1 text-[11px] text-[#7A8A90]">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {n.href && (
                      <Link href={n.href} className="rounded-lg border border-[#DCE5E2] bg-white px-3 py-1.5 text-xs font-semibold text-[#087F83] hover:bg-[#E4EFEC]">
                        Open
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markOneRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F8F6F0] px-3 py-1.5 text-xs font-semibold text-[#202B2F] hover:bg-[#E4EFEC]"
                      >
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
