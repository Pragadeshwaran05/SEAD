"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  X,
} from "lucide-react";
import {
  ADMIN_CREATABLE_ROLES,
  type AdminUserRecord,
  type SeadUserRole,
} from "@/lib/admin-types";

interface AddUserModalProps {
  open: boolean;
  defaultRole?: SeadUserRole;
  onClose: () => void;
  onCreated: (user: AdminUserRecord) => void;
}

export default function AddUserModal({
  open,
  defaultRole = "student",
  onClose,
  onCreated,
}: AddUserModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [institution, setInstitution] = useState("");
  const [role, setRole] = useState<SeadUserRole>(defaultRole);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function resetForm() {
    setFullName("");
    setEmail("");
    setPhone("");
    setInstitution("");
    setRole(defaultRole);
    setPassword("");
    setShowPassword(false);
    setIsActive(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);

    if (fullName.trim().length < 2) {
      setError("Please enter a valid full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          institution: institution.trim(),
          role,
          password,
          isActive,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setError(payload.message || "Unable to create user account.");
        return;
      }

      setSuccess(`Account created for ${payload.user.fullName}.`);
      onCreated(payload.user as AdminUserRecord);
      resetForm();
      setTimeout(() => {
        setSuccess(null);
        onClose();
      }, 900);
    } catch {
      setError("Network error while creating user account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      onClick={(e) => {
        if (
          !submitting &&
          panelRef.current &&
          !panelRef.current.contains(e.target as Node)
        ) {
          onClose();
        }
      }}
      className="admin-modal-dialog"
      aria-labelledby="add-user-modal-title"
    >
      <div
        ref={panelRef}
        className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EDF2F0] bg-[#202B2F] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5A52E] text-[#202B2F]">
              <UserPlus size={20} />
            </div>
            <div>
              <h2 id="add-user-modal-title" className="text-base font-bold">
                Add New User
              </h2>
              <p className="text-xs text-[#A9BCBF]">
                Register a new account in the SEAD platform
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
            >
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Dr. Kavya Nair"
                className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@institution.edu"
                className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Role *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as SeadUserRole)}
                className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
              >
                {ADMIN_CREATABLE_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Institution
              </label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="College or Organization"
                className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">
                Initial Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] py-2.5 pl-3.5 pr-10 text-sm text-[#202B2F] outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#536166] hover:text-[#087F83]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#F8F6F0] px-3.5 py-2.5 text-sm text-[#202B2F]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#087F83]"
            />
            <span>Activate account immediately (allow sign-in)</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EDF2F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[#DCE5E2] bg-white px-4 py-2.5 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E5A52E] px-5 py-2.5 text-sm font-bold text-[#202B2F] shadow-sm transition hover:bg-[#F1B645] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  Create User
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
