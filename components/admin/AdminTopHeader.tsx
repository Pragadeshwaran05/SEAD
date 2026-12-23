"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Loader2,
  LogOut,
  Menu,
  Search,
  Settings,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAdminSidebar } from "@/components/admin/AdminSidebarContext";
import { useAdminUser } from "@/components/admin/AdminUserContext";
import type {
  AdminNotificationItem,
  AdminSearchResult,
} from "@/lib/admin-types";

interface AdminTopHeaderProps {
  title?: string;
  subtitle?: string;
  notifications?: AdminNotificationItem[];
  unreadCount?: number;
  onNotificationsChange?: (items: AdminNotificationItem[], unread: number) => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSearchIcon(type: AdminSearchResult["type"]) {
  switch (type) {
    case "user":
      return Users;
    case "project":
      return FolderKanban;
    case "paper":
      return FileText;
    case "submission":
      return ClipboardCheck;
    case "institution":
      return Building2;
  }
}

export default function AdminTopHeader({
  title = "Admin Dashboard",
  subtitle = "Monitor users, research activities, submissions and approvals across SEAD.",
  notifications: initialNotifications,
  unreadCount: initialUnreadCount,
}: AdminTopHeaderProps) {
  const router = useRouter();
  const { admin } = useAdminUser();
  const { isMobileOpen, openMobileMenu } = useAdminSidebar();

  const [fetchedUnreadCount, setFetchedUnreadCount] = useState<number>(0);
  const unreadCount = initialUnreadCount ?? fetchedUnreadCount;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<AdminSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const searchRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  // Fetch unread count on sub-pages that don't pass initialUnreadCount
  useEffect(() => {
    if (initialUnreadCount !== undefined || initialNotifications !== undefined) {
      return;
    }
    let active = true;
    fetch("/api/admin/notifications?limit=12", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        setFetchedUnreadCount(
          typeof data.unreadCount === "number" ? data.unreadCount : 0
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialNotifications, initialUnreadCount]);

  // Debounced live search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok && data.success) {
          setSearchResults(data.results ?? []);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setSearchLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Close menus on outside click / Escape
  useEffect(() => {
    function handleMouseDown(event: MouseEvent) {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setProfileOpen(false);
      router.replace("/login");
      router.refresh();
    }
  }

  const initials = getInitials(admin.fullName);

  return (
    <header className="sticky top-0 z-20 border-b border-[#DCE5E2] bg-white/95 backdrop-blur">
      <div className="px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 xl:flex-nowrap xl:gap-5">
          {/* Left: Hamburger + Title */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={openMobileMenu}
              aria-label="Open navigation menu"
              aria-expanded={isMobileOpen}
              aria-controls="admin-mobile-drawer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE5E2] bg-[#F8F6F0] text-[#202B2F] transition hover:border-[#087F83] hover:text-[#087F83] lg:hidden"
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

          {/* Right: Search + Notifications + Profile */}
          <div className="flex w-full shrink-0 items-center justify-end gap-2.5 sm:w-auto sm:gap-3">
            {/* Search Field */}
            <div ref={searchRef} className="relative flex-1 sm:w-64 sm:flex-none xl:w-72">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  setSearchOpen(true);
                  if (val.trim().length < 2) {
                    setSearchResults([]);
                    setSearchLoading(false);
                  }
                }}
                placeholder="Search users, projects, papers..."
                aria-label="Search users, projects, and papers"
                className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-8 text-sm text-[#202B2F] placeholder:text-[#7A8A90] outline-none transition focus:border-[#087F83] focus:bg-white focus:ring-2 focus:ring-[#087F83]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A8A90] hover:text-[#202B2F]"
                >
                  <X size={14} />
                </button>
              )}

              {searchOpen && searchQuery.trim().length >= 2 && (
                <div
                  role="region"
                  aria-label="Search results"
                  className="absolute left-0 right-0 mt-2 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-xl sm:left-auto sm:w-80"
                >
                  <div className="border-b border-[#EDF2F0] bg-[#F8F6F0] px-3.5 py-2 text-xs font-semibold text-[#536166]">
                    Search Results
                  </div>
                  {searchLoading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-6 text-xs text-[#536166]">
                      <Loader2 size={15} className="animate-spin text-[#087F83]" />
                      Searching SEAD...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-[#536166]">
                      No matching users, projects, or papers found.
                    </div>
                  ) : (
                    <ul className="max-h-72 divide-y divide-[#EDF2F0] overflow-y-auto">
                      {searchResults.map((res) => {
                        const Icon = getSearchIcon(res.type);
                        return (
                          <li key={res.id}>
                            <Link
                              href={res.href}
                              onClick={() => setSearchOpen(false)}
                              className="flex items-start gap-2.5 px-3.5 py-2.5 transition hover:bg-[#F8F6F0]"
                            >
                              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E4EFEC] text-[#087F83]">
                                <Icon size={14} />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#202B2F]">
                                  {res.title}
                                </p>
                                <p className="truncate text-xs text-[#536166]">
                                  {res.subtitle}
                                </p>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Notification Icon (navigates to Notifications page) */}
            <Link
              href="/admin/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5E2] bg-white text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC] hover:text-[#087F83]"
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5A52E] px-1 text-[11px] font-bold text-[#202B2F] shadow-sm">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Link>

            {/* Admin Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setSearchOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="Administrator account menu"
                className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-2 py-1.5 text-left transition hover:border-[#087F83] hover:bg-[#F8F6F0] sm:px-2.5"
              >
                {admin.avatarUrl ? (
                  <Image
                    src={admin.avatarUrl}
                    alt={admin.fullName}
                    width={36}
                    height={36}
                    unoptimized
                    className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-[#E4EFEC]"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#087F83] text-xs font-bold text-white ring-2 ring-[#E4EFEC]">
                    {initials}
                  </div>
                )}

                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[140px] truncate text-sm font-bold text-[#202B2F]">
                    {admin.fullName}
                  </p>
                  <p className="text-[11px] font-medium text-[#536166]">
                    Platform Admin
                  </p>
                </div>

                <ChevronDown
                  size={15}
                  className={`hidden text-[#536166] transition-transform sm:block ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="region"
                  aria-label="Admin profile menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-xl"
                >
                  <div className="border-b border-[#EDF2F0] bg-[#F8F6F0] px-4 py-3">
                    <p className="truncate text-sm font-bold text-[#202B2F]">
                      {admin.fullName}
                    </p>
                    <p className="truncate text-xs text-[#536166]">
                      {admin.email}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      href="/admin/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] transition hover:bg-[#E4EFEC] hover:text-[#087F83]"
                    >
                      <UserCircle size={17} />
                      View Profile
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] transition hover:bg-[#E4EFEC] hover:text-[#087F83]"
                    >
                      <Settings size={17} />
                      Account Settings
                    </Link>
                    <hr className="my-1.5 border-[#EDF2F0]" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                    >
                      <LogOut size={17} />
                      {loggingOut ? "Signing out..." : "Logout"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
