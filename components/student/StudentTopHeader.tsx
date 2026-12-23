"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  UserCircle,
} from "lucide-react";
import { useStudentSidebar } from "@/components/student/StudentSidebarContext";
import { useStudentUser } from "@/components/student/StudentUserContext";
import type { NotificationItem } from "@/lib/student-types";

interface StudentTopHeaderProps {
  title?: string;
  subtitle?: string;
  notifications?: NotificationItem[];
  unreadCount?: number;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function StudentTopHeader({
  title = "Student Dashboard",
  subtitle = "Track your research, collaborate with your team and grow your innovations.",
  notifications = [],
  unreadCount = 0,
}: StudentTopHeaderProps) {
  const router = useRouter();
  const student = useStudentUser();
  const { isMobileOpen, openMobileMenu } = useStudentSidebar();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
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

  const initials = getInitials(student.fullName);

  return (
    <header className="sticky top-0 z-20 border-b-2 border-[#087F83] bg-white">
      <div className="px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile Hamburger + Page Title */}
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label="Open navigation menu"
            aria-expanded={isMobileOpen}
            aria-controls="student-mobile-drawer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4DFDC] bg-[#F8F6F0] text-[#202B2F] transition hover:border-[#087F83] hover:text-[#087F83] focus-visible:outline-2 focus-visible:outline-[#087F83] lg:hidden"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-[#202B2F] sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 truncate text-xs text-[#536166] sm:text-sm">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Notifications & Profile Dropdown */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
          {/* Notification Bell */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5E2] bg-white text-[#202B2F] transition hover:border-[#087F83] hover:bg-[#E4EFEC] hover:text-[#087F83] focus-visible:outline-2 focus-visible:outline-[#087F83]"
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5A52E] px-1 text-[11px] font-bold text-[#202B2F] shadow-sm">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="region"
                aria-label="Notifications panel"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#EDF2F0] bg-[#F8F6F0] px-4 py-3">
                  <span className="text-sm font-bold text-[#202B2F]">
                    Notifications
                  </span>
                  <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-xs font-semibold text-[#087F83]">
                    {unreadCount} unread
                  </span>
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <Bell
                      size={24}
                      className="mx-auto text-[#8FA5AA]"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-semibold text-[#202B2F]">
                      No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-[#536166]">
                      Mentor updates, submission alerts, and team messages will
                      appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-72 divide-y divide-[#EDF2F0] overflow-y-auto">
                    {notifications.map((item) => (
                      <li key={item.id} className="px-4 py-3 hover:bg-[#F8F6F0]">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[#202B2F]">
                            {item.title}
                          </p>
                          {!item.read && (
                            <span
                              aria-label="Unread"
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#087F83]"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#536166]">
                          {item.message}
                        </p>
                        {item.createdAt && (
                          <p className="mt-1 text-[11px] text-[#8FA5AA]">
                            {formatShortDate(item.createdAt)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-label="Student account menu"
              className="flex items-center gap-2.5 rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-1.5 text-left transition hover:border-[#087F83] hover:bg-[#F8F6F0] focus-visible:outline-2 focus-visible:outline-[#087F83]"
            >
              {student.avatarUrl ? (
                <Image
                  src={student.avatarUrl}
                  alt={student.fullName}
                  width={36}
                  height={36}
                  unoptimized
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-[#E4EFEC]"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#087F83] text-xs font-bold text-white ring-2 ring-[#E4EFEC]">
                  {initials}
                </div>
              )}

              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[150px] truncate text-sm font-bold text-[#202B2F]">
                  {student.fullName}
                </p>
                <p className="text-[11px] font-medium capitalize text-[#536166]">
                  Student
                </p>
              </div>

              <ChevronDown
                size={16}
                className={`hidden text-[#536166] transition-transform sm:block ${
                  profileOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <div
                role="region"
                aria-label="Account menu"
                className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-xl"
              >
                <div className="border-b border-[#EDF2F0] bg-[#F8F6F0] px-4 py-3">
                  <p className="truncate text-sm font-bold text-[#202B2F]">
                    {student.fullName}
                  </p>
                  <p className="truncate text-xs text-[#536166]">
                    {student.email}
                  </p>
                </div>

                <div className="p-1.5">
                  <Link
                    href="/student/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] transition hover:bg-[#E4EFEC] hover:text-[#087F83]"
                  >
                    <UserCircle size={17} />
                    My Profile
                  </Link>
                  <Link
                    href="/student/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#202B2F] transition hover:bg-[#E4EFEC] hover:text-[#087F83]"
                  >
                    <Settings size={17} />
                    Settings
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
