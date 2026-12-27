"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Bell,
  Database,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Send,
  Settings,
  UserCheck,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useResearcherSidebar } from "@/components/researcher/ResearcherSidebarContext";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const RESEARCHER_NAV_ITEMS: readonly NavItem[] = [
  { label: "Dashboard", href: "/researcher/dashboard", icon: LayoutDashboard },
  { label: "My Research Projects", href: "/researcher/projects", icon: FolderKanban },
  { label: "Research Collaborations", href: "/researcher/collaborations", icon: Users },
  { label: "Research Paper Management", href: "/researcher/papers", icon: FileText },
  { label: "My Publications", href: "/researcher/publications", icon: Award },
  { label: "Dataset Management", href: "/researcher/datasets", icon: Database },
  { label: "Research Submissions", href: "/researcher/submissions", icon: Send },
  { label: "Reviewer Feedback", href: "/researcher/feedback", icon: MessageSquareText },
  { label: "Mentor Communication", href: "/researcher/mentor", icon: UserCheck },
  { label: "Notifications", href: "/researcher/notifications", icon: Bell },
  { label: "My Profile", href: "/researcher/profile", icon: UserCircle },
  { label: "Settings", href: "/researcher/settings", icon: Settings },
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
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
        <Link
          href="/researcher/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[#E5A52E]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E5A52E] shadow-sm">
            <GraduationCap size={23} className="text-[#202B2F]" />
          </div>
          <div className="min-w-0">
            <span className="block text-xl font-extrabold leading-tight tracking-wide">
              SEAD
            </span>
            <span className="block text-[11px] font-medium leading-tight text-[#A9BCBF]">
              Researcher Workspace
            </span>
          </div>
        </Link>

        {showCloseButton && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav
        aria-label="Researcher workspace navigation"
        className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-3.5 py-3 lg:overflow-hidden"
      >
        <ul className="flex h-full flex-col justify-between gap-0.5">
          {RESEARCHER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/researcher/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <li key={item.href} className="min-h-0">
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-medium leading-tight transition-all focus-visible:outline-2 focus-visible:outline-[#E5A52E] ${
                    isActive
                      ? "bg-[#087F83] text-white shadow-sm ring-1 ring-[#139B9F]"
                      : "text-white/90 hover:bg-[#2A393E] hover:text-white"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full bg-[#E5A52E]"
                    />
                  )}
                  <Icon
                    size={17}
                    className={
                      isActive
                        ? "shrink-0 text-[#E5A52E]"
                        : "shrink-0 text-[#9AB0B5] group-hover:text-[#E5A52E]"
                    }
                  />
                  <span className="truncate">{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5A52E]"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-white/10 bg-[#172226] px-3.5 py-3">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#F1D5D5] transition hover:bg-red-500/15 hover:text-white disabled:opacity-60"
        >
          <LogOut size={18} className="shrink-0 text-[#E5A52E]" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export default function ResearcherSidebar() {
  const pathname = usePathname();
  const { isMobileOpen, closeMobileMenu } = useResearcherSidebar();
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
        aria-label="Researcher sidebar"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:h-dvh lg:w-[272px] lg:flex-col lg:border-r lg:border-[#2C3A3F] lg:shadow-lg"
      >
        <SidebarContent pathname={pathname} />
      </aside>

      <dialog
        ref={dialogRef}
        id="researcher-mobile-drawer"
        aria-label="Researcher navigation drawer"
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
        className="researcher-drawer-dialog lg:hidden"
      >
        <div ref={sheetRef} className="h-full w-[min(280px,86vw)] shadow-2xl">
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
