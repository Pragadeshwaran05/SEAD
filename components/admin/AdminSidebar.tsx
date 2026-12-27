"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpenCheck,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogOut,
  Microscope,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAdminSidebar } from "@/components/admin/AdminSidebarContext";

interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface AdminNavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: readonly AdminNavItem[];
}

export const ADMIN_TOP_LINK: AdminNavItem = {
  label: "Dashboard Overview",
  href: "/admin/dashboard",
  icon: LayoutDashboard,
};

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    id: "user-institution",
    label: "User & Institution",
    icon: Users,
    items: [
      { label: "User Management", href: "/admin/users", icon: Users },
      { label: "Student Management", href: "/admin/students", icon: GraduationCap },
      { label: "Faculty Management", href: "/admin/faculty", icon: BookOpenCheck },
      { label: "Researcher Management", href: "/admin/researchers", icon: FlaskConical },
      { label: "Institution Management", href: "/admin/institutions", icon: Building2 },
    ],
  },
  {
    id: "research-management",
    label: "Research Management",
    icon: Microscope,
    items: [
      {
        label: "Research Project Management",
        href: "/admin/projects",
        icon: FolderKanban,
      },
      {
        label: "Research Paper Management",
        href: "/admin/papers",
        icon: FileText,
      },
    ],
  },
  {
    id: "review-approval",
    label: "Review & Approval",
    icon: ShieldCheck,
    items: [
      {
        label: "Submission & Approval Management",
        href: "/admin/submissions",
        icon: ClipboardCheck,
      },
      {
        label: "Reviewer Management",
        href: "/admin/reviewers",
        icon: UserCheck,
      },
    ],
  },
  {
    id: "insights-system",
    label: "Insights & System",
    icon: LineChart,
    items: [
      { label: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
      { label: "System Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export const ADMIN_PROFILE_LINK: AdminNavItem = {
  label: "Admin Profile",
  href: "/admin/profile",
  icon: UserCircle,
};

function isRouteActive(pathname: string, href: string): boolean {
  return (
    pathname === href ||
    (href !== "/admin/dashboard" && pathname.startsWith(`${href}/`))
  );
}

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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "user-institution": true,
    "research-management": true,
    "review-approval": true,
    "insights-system": true,
  });

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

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

  const DashboardIcon = ADMIN_TOP_LINK.icon;
  const dashboardActive = isRouteActive(pathname, ADMIN_TOP_LINK.href);
  const ProfileIcon = ADMIN_PROFILE_LINK.icon;
  const profileActive = isRouteActive(pathname, ADMIN_PROFILE_LINK.href);

  return (
    <div className="flex h-full w-full flex-col bg-[#202B2F] text-white">
      {/* Brand Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
        <Link
          href="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5A52E] shadow-sm">
            <GraduationCap size={23} className="text-[#202B2F]" />
          </div>
          <div className="min-w-0">
            <span className="block text-xl font-extrabold leading-tight tracking-wide text-white">
              SEAD
            </span>
            <span className="block text-[11px] font-medium leading-tight text-[#A9BCBF]">
              Admin Workspace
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

      {/* Grouped Navigation */}
      <nav
        aria-label="Admin workspace navigation"
        className="flex-1 space-y-2 overflow-y-auto px-3.5 py-4"
      >
        {/* Top standalone link: Dashboard Overview */}
        <Link
          href={ADMIN_TOP_LINK.href}
          onClick={onNavigate}
          aria-current={dashboardActive ? "page" : undefined}
          className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] ${
            dashboardActive
              ? "bg-[#087F83] text-white shadow-sm ring-1 ring-[#139B9F]"
              : "text-white/90 hover:bg-[#2A393E] hover:text-white"
          }`}
        >
          {dashboardActive && (
            <span
              aria-hidden="true"
              className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-[#E5A52E]"
            />
          )}
          <DashboardIcon
            size={18}
            className={
              dashboardActive
                ? "shrink-0 text-[#E5A52E]"
                : "shrink-0 text-[#9AB0B5] group-hover:text-[#E5A52E]"
            }
          />
          <span className="truncate">{ADMIN_TOP_LINK.label}</span>
          {dashboardActive && (
            <span
              aria-hidden="true"
              className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5A52E]"
            />
          )}
        </Link>

        {/* Expandable Navigation Groups */}
        <div className="space-y-1.5 pt-1">
          {ADMIN_NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const hasActiveChild = group.items.some((item) =>
              isRouteActive(pathname, item.href)
            );
            const isOpen = openGroups[group.id] || hasActiveChild;

            return (
              <div key={group.id} className="rounded-xl bg-[#1A2428]/55 p-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isOpen}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold uppercase tracking-wider transition hover:bg-white/5 ${
                    hasActiveChild ? "text-[#E5A52E]" : "text-[#A9BCBF]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <GroupIcon size={15} className="shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  <ChevronDown
                    size={15}
                    className={`shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <ul className="mt-1 space-y-0.5 pl-1.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isRouteActive(pathname, item.href);

                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={onNavigate}
                            aria-current={active ? "page" : undefined}
                            title={item.label}
                            className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium leading-tight transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] ${
                              active
                                ? "bg-[#087F83] text-white shadow-sm ring-1 ring-[#139B9F]"
                                : "text-white/85 hover:bg-[#2A393E] hover:text-white"
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-[#E5A52E]"
                              />
                            )}
                            <Icon
                              size={16}
                              className={`shrink-0 transition-colors ${
                                active
                                  ? "text-[#E5A52E]"
                                  : "text-[#9AB0B5] group-hover:text-[#E5A52E]"
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Standalone Link: Admin Profile */}
        <div className="border-t border-white/10 pt-2">
          <Link
            href={ADMIN_PROFILE_LINK.href}
            onClick={onNavigate}
            aria-current={profileActive ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] ${
              profileActive
                ? "bg-[#087F83] text-white shadow-sm ring-1 ring-[#139B9F]"
                : "text-white/90 hover:bg-[#2A393E] hover:text-white"
            }`}
          >
            <ProfileIcon
              size={18}
              className={
                profileActive
                  ? "shrink-0 text-[#E5A52E]"
                  : "shrink-0 text-[#9AB0B5] group-hover:text-[#E5A52E]"
              }
            />
            <span className="truncate">{ADMIN_PROFILE_LINK.label}</span>
          </Link>
        </div>
      </nav>

      {/* Dark Footer Logout */}
      <div className="shrink-0 border-t border-white/10 bg-[#172226] px-3.5 py-3">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#F1D5D5] transition hover:bg-red-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A52E] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut size={18} className="shrink-0 text-[#E5A52E]" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const { isMobileOpen, closeMobileMenu } = useAdminSidebar();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isMobileOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isMobileOpen]);

  useEffect(() => {
    closeMobileMenu();
  }, [pathname, closeMobileMenu]);

  return (
    <>
      <aside
        aria-label="Admin sidebar"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-dvh lg:w-[272px] lg:flex-col lg:border-r lg:border-[#2C3A3F] lg:shadow-lg xl:w-[305px]"
      >
        <SidebarContent pathname={pathname} />
      </aside>

      <dialog
        ref={dialogRef}
        id="admin-mobile-drawer"
        aria-label="Admin navigation drawer"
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
        className="admin-drawer-dialog lg:hidden"
      >
        <div ref={sheetRef} className="h-full w-[min(305px,86vw)] shadow-2xl">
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
