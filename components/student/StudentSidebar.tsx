"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  FilePlus2,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  TrendingUp,
  UserCheck,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStudentSidebar } from "@/components/student/StudentSidebarContext";

interface SidebarNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const STUDENT_NAV_ITEMS: readonly SidebarNavItem[] = [
  {
    label: "Dashboard",
    href: "/student/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Submit Research",
    href: "/student/submit-research",
    icon: FilePlus2,
  },
  {
    label: "My Projects",
    href: "/student/projects",
    icon: FolderKanban,
  },
  {
    label: "Team Collaboration",
    href: "/student/team-collaboration",
    icon: Users,
  },
  {
    label: "My Mentor",
    href: "/student/mentor",
    icon: UserCheck,
  },
  {
    label: "Project Progress",
    href: "/student/progress",
    icon: TrendingUp,
  },
  {
    label: "Certificates & Achievements",
    href: "/student/certificates",
    icon: Award,
  },
  {
    label: "My Profile",
    href: "/student/profile",
    icon: UserCircle,
  },
  {
    label: "Settings",
    href: "/student/settings",
    icon: Settings,
  },
];

function SidebarContent({
  pathname,
  onNavigate,
  onCloseMobile,
  showCloseButton,
}: {
  pathname: string;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
  showCloseButton?: boolean;
}) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      onNavigate?.();
      window.location.replace("/login");
    }
  }

  return (
    <div className="flex h-full w-full flex-col bg-[#202B2F] text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link
          href="/student/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5A52E] shadow-sm">
            <GraduationCap size={23} className="text-[#202B2F]" />
          </div>
          <div className="min-w-0">
            <span className="block text-xl font-extrabold tracking-wide text-white">
              SEAD
            </span>
            <span className="block text-[11px] font-medium leading-tight text-[#A9BCBF]">
              Research &amp; Internship Platform
            </span>
          </div>
        </Link>

        {showCloseButton && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#E5A52E]"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Student portal navigation"
        className="flex-1 overflow-y-auto px-3.5 py-3.5 lg:overflow-hidden"
      >
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8FA5AA]">
          Student Workspace
        </p>
        <ul className="space-y-0.5">
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/student/dashboard" &&
                pathname.startsWith(`${item.href}/`));

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] ${
                    isActive
                      ? "bg-[#087F83] text-white shadow-sm ring-1 ring-[#139B9F]"
                      : "text-[#D3DEE0] hover:bg-[#2A393E] hover:text-white"
                  }`}
                >
                  <Icon
                    size={19}
                    className={`shrink-0 transition-colors ${
                      isActive
                        ? "text-[#E5A52E]"
                        : "text-[#8FA5AA] group-hover:text-[#E5A52E]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-[#E5A52E]"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout Action (Item 10) */}
      <div className="border-t border-white/10 bg-[#172226] px-3.5 py-3.5">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#F1D5D5] transition hover:bg-red-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut size={19} className="shrink-0 text-[#E5A52E]" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export default function StudentSidebar() {
  const pathname = usePathname();
  const { isMobileOpen, closeMobileMenu } = useStudentSidebar();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isMobileOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isMobileOpen]);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    closeMobileMenu();
  }, [pathname, closeMobileMenu]);

  return (
    <>
      {/* Fixed Desktop Sidebar (~256px) */}
      <aside
        aria-label="Student sidebar"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-dvh lg:w-[256px] lg:flex-col lg:border-r lg:border-[#2C3A3F] lg:shadow-lg"
      >
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile & Tablet Collapsible Drawer (< lg) */}
      <dialog
        ref={dialogRef}
        id="student-mobile-drawer"
        aria-label="Student navigation drawer"
        onClose={closeMobileMenu}
        onCancel={(e) => {
          e.preventDefault();
          closeMobileMenu();
        }}
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            closeMobileMenu();
          }
        }}
        className="student-drawer-dialog lg:hidden"
      >
        <div
          ref={sheetRef}
          className="h-full w-[min(256px,84vw)] shadow-2xl"
        >
          <SidebarContent
            pathname={pathname}
            onNavigate={closeMobileMenu}
            onCloseMobile={closeMobileMenu}
            showCloseButton
          />
        </div>
      </dialog>
    </>
  );
}
