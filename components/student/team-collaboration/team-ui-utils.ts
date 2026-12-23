import {
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileUp,
  Layers,
  MessageSquare,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type {
  TaskPriority,
  TaskStatus,
  TeamActivityItem,
  TeamStatus,
} from "@/lib/team-types";

export function formatTeamDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatActivityTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return formatTeamDate(iso);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getTeamStatusBadgeClass(status: TeamStatus): string {
  switch (status) {
    case "Active":
      return "bg-emerald-600 text-white";
    case "Under Review":
      return "bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30";
    case "Completed":
      return "bg-indigo-100 text-indigo-800 border border-indigo-200";
    case "Archived":
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
}

export function getTaskStatusBadgeClass(status: TaskStatus): string {
  switch (status) {
    case "To Do":
      return "bg-[#E4EFEC] text-[#087F83] border border-[#B9DAD5]";
    case "In Progress":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "Submitted":
      return "bg-[#F8EBCF] text-[#76500D] border border-[#E5A52E]/40";
    case "Completed":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200";
  }
}

export function getPriorityBadgeClass(priority: TaskPriority): string {
  switch (priority) {
    case "Urgent":
      return "bg-red-50 text-red-700 border border-red-200";
    case "High":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Medium":
      return "bg-[#E4EFEC] text-[#087F83] border border-[#B9DAD5]";
    case "Low":
      return "bg-slate-100 text-slate-600 border border-slate-200";
  }
}

export function getActivityVisual(type: TeamActivityItem["type"]): {
  icon: LucideIcon;
  bgClass: string;
} {
  switch (type) {
    case "task_completed":
      return {
        icon: CheckCircle2,
        bgClass: "bg-emerald-100 text-emerald-700",
      };
    case "document_uploaded":
      return {
        icon: FileUp,
        bgClass: "bg-blue-100 text-blue-700",
      };
    case "meeting_scheduled":
    case "meeting_completed":
      return {
        icon: Calendar,
        bgClass: "bg-purple-100 text-purple-700",
      };
    case "task_assigned":
    case "task_created":
    case "task_submitted":
      return {
        icon: ClipboardList,
        bgClass: "bg-amber-100 text-amber-700",
      };
    case "announcement_posted":
      return {
        icon: BellRing,
        bgClass: "bg-[#F8EBCF] text-[#76500D]",
      };
    case "project_status_changed":
      return {
        icon: Layers,
        bgClass: "bg-[#E4EFEC] text-[#087F83]",
      };
    case "mentor_feedback":
      return {
        icon: MessageSquare,
        bgClass: "bg-[#E4EFEC] text-[#087F83]",
      };
    case "member_joined":
      return {
        icon: UserPlus,
        bgClass: "bg-[#E4EFEC] text-[#087F83]",
      };
  }
}
