"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import AddUserModal from "@/components/admin/AddUserModal";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import {
  ADMIN_CREATABLE_ROLES,
  ROLE_LABELS,
  type AdminUserRecord,
  type SeadUserRole,
} from "@/lib/admin-types";

interface AdminUsersManagerClientProps {
  title: string;
  subtitle: string;
  fixedRole?: SeadUserRole;
  initialQuery?: string;
}

function getRoleBadgeClass(role: string): string {
  switch (role) {
    case "admin":
      return "bg-[#202B2F] text-[#E5A52E]";
    case "student":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "faculty":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "researcher":
      return "bg-[#FDF3DC] text-[#9A6810] border-[#E5A52E]/40";
    case "mentor":
      return "bg-[#E4EFEC] text-[#087F83] border-[#B9DAD5]";
    case "college":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "industry_expert":
      return "bg-sky-50 text-sky-700 border-sky-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

export default function AdminUsersManagerClient({
  title,
  subtitle,
  fixedRole,
  initialQuery = "",
}: AdminUsersManagerClientProps) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [roleFilter, setRoleFilter] = useState<string>(fixedRole ?? "all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRecord | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("role", fixedRole ?? roleFilter);
      params.set("status", statusFilter);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.message || "Unable to load users.",
        });
        return;
      }
      setUsers(data.items ?? []);
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while loading users.",
      });
    } finally {
      setLoading(false);
    }
  }, [fixedRole, roleFilter, statusFilter, query]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 180);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function handleToggleActive(user: AdminUserRecord) {
    setBusyId(user.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.message || "Unable to update account status.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `${user.fullName} is now ${!user.isActive ? "active" : "inactive"}.`,
      });
      loadUsers();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRoleChange(user: AdminUserRecord, nextRole: string) {
    setBusyId(user.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.message || "Unable to change user role.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Updated ${user.fullName} role to ${ROLE_LABELS[nextRole] ?? nextRole}.`,
      });
      loadUsers();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.message || "Unable to delete user.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Removed account for ${deleteTarget.email}.`,
      });
      setDeleteTarget(null);
      loadUsers();
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <AdminTopHeader title={title} subtitle={subtitle} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertCircle size={17} />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Toolbar */}
        <section className="flex flex-col gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 md:max-w-sm">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by name, email, or institution..."
                className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83] focus:bg-white"
              />
            </div>

            {!fixedRole && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm font-medium text-[#202B2F] outline-none focus:border-[#087F83]"
              >
                <option value="all">All Roles</option>
                {ADMIN_CREATABLE_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm font-medium text-[#202B2F] outline-none focus:border-[#087F83]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={loadUsers}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DCE5E2] bg-white px-3.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0]"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E5A52E] px-4 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645]"
            >
              <UserPlus size={16} />
              Add {fixedRole ? ROLE_LABELS[fixedRole] : "User"}
            </button>
          </div>
        </section>

        {/* Data Table */}
        <section className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#EDF2F0] px-5 py-3.5">
            <p className="text-sm font-bold text-[#202B2F]">
              Accounts ({users.length})
            </p>
            <span className="text-xs text-[#536166]">Live MongoDB records</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#536166]">
              <Loader2 size={18} className="animate-spin text-[#087F83]" />
              Loading records...
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
                <Users size={22} />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#202B2F]">
                No matching accounts found
              </h3>
              <p className="mt-1 max-w-sm text-xs text-[#536166]">
                Try adjusting your filters or click Add{" "}
                {fixedRole ? ROLE_LABELS[fixedRole] : "User"} to create a new
                account in MongoDB.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-[#F8F6F0] text-xs font-bold uppercase tracking-wide text-[#536166]">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Institution</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Submissions / Teams</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0]">
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="transition hover:bg-[#F8F6F0]/60"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#202B2F]">
                          {user.fullName}
                        </p>
                        <p className="text-xs text-[#536166]">{user.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">
                        {user.institution || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        {fixedRole ? (
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getRoleBadgeClass(
                              user.role
                            )}`}
                          >
                            {ROLE_LABELS[user.role] ?? user.role}
                          </span>
                        ) : (
                          <select
                            aria-label={`Role for ${user.fullName}`}
                            value={user.role}
                            disabled={busyId === user.id}
                            onChange={(e) =>
                              handleRoleChange(user, e.target.value)
                            }
                            className="rounded-lg border border-[#DCE5E2] bg-white px-2 py-1 text-xs font-semibold text-[#202B2F] outline-none focus:border-[#087F83]"
                          >
                            {ADMIN_CREATABLE_ROLES.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[#536166]">
                        {user.submissionsCount ?? 0} proposals ·{" "}
                        {user.teamsCount ?? 0} teams
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            user.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-gray-200 bg-gray-100 text-gray-600"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#536166]">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => handleToggleActive(user)}
                            title={
                              user.isActive
                                ? "Deactivate account"
                                : "Activate account"
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5E2] bg-white text-[#536166] transition hover:border-[#087F83] hover:text-[#087F83] disabled:opacity-50"
                          >
                            {user.isActive ? (
                              <UserX size={15} />
                            ) : (
                              <UserCheck size={15} />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => setDeleteTarget(user)}
                            title="Delete account"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5E2] bg-white text-[#536166] transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <AddUserModal
        open={addOpen}
        defaultRole={fixedRole ?? "student"}
        onClose={() => setAddOpen(false)}
        onCreated={() => {
          setFeedback({ type: "success", message: "User created successfully." });
          loadUsers();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.fullName} (${deleteTarget.email}) from SEAD? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Account"
        variant="danger"
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
