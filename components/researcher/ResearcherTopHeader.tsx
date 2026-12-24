"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Settings, UserCircle } from "lucide-react";
import { useResearcherSidebar } from "@/components/researcher/ResearcherSidebarContext";
import { useResearcherUser } from "@/components/researcher/ResearcherUserContext";

export default function ResearcherTopHeader({
  title,
  subtitle,
  unreadCount: initialUnreadCount,
}: {
  title: string;
  subtitle: string;
  unreadCount?: number;
}) {
  const router = useRouter();
  const { researcher } = useResearcherUser();
  const { isMobileOpen, openMobileMenu } = useResearcherSidebar();

  const [fetchedUnread, setFetchedUnread] = useState(0);
  const unreadCount = initialUnreadCount ?? fetchedUnread;
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialUnreadCount !== undefined) return;
    let active = true;
    fetch("/api/researcher/notifications?limit=20", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success) setFetchedUnread(data.unreadCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialUnreadCount]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const initials = researcher.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "R";

  return (
    <header className="sticky top-0 z-20 border-b border-[#DCE5E2] bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label="Open navigation menu"
            aria-expanded={isMobileOpen}
            aria-controls="researcher-mobile-drawer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] text-[#202B2F] lg:hidden"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-[#202B2F] sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 truncate text-xs text-[#536166] sm:text-[13px]">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/researcher/notifications"
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5E2] bg-white text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC] hover:text-[#087F83]"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5A52E] px-1 text-[11px] font-bold text-[#202B2F]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-1.5 text-left transition hover:border-[#087F83]"
            >
              {researcher.avatarUrl ? (
                <Image
                  src={researcher.avatarUrl}
                  alt={researcher.fullName}
                  width={34}
                  height={34}
                  unoptimized
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-[#E4EFEC]"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#087F83] text-xs font-bold text-white ring-2 ring-[#E4EFEC]">
                  {initials}
                </div>
              )}
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[140px] truncate text-sm font-bold text-[#202B2F]">
                  {researcher.fullName}
                </p>
                <p className="text-[11px] font-medium text-[#536166]">Researcher</p>
              </div>
              <ChevronDown size={15} className="hidden text-[#536166] sm:block" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-xl">
                <div className="border-b border-[#EDF2F0] bg-[#F8F6F0] px-4 py-3">
                  <p className="truncate text-sm font-bold text-[#202B2F]">
                    {researcher.fullName}
                  </p>
                  <p className="truncate text-xs text-[#536166]">
                    {researcher.email}
                  </p>
                </div>
                <div className="p-1.5">
                  <Link
                    href="/researcher/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] hover:bg-[#E4EFEC] hover:text-[#087F83]"
                  >
                    <UserCircle size={17} /> My Profile
                  </Link>
                  <Link
                    href="/researcher/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] hover:bg-[#E4EFEC] hover:text-[#087F83]"
                  >
                    <Settings size={17} /> Settings
                  </Link>
                  <hr className="my-1.5 border-[#EDF2F0]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    <LogOut size={17} /> {loggingOut ? "Signing out..." : "Logout"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
