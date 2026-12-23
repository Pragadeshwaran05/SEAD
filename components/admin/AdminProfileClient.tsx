"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save, ShieldCheck } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import { useAdminUser } from "@/components/admin/AdminUserContext";

export default function AdminProfileClient() {
  const { admin, setAdmin } = useAdminUser();
  const [fullName, setFullName] = useState(admin.fullName);
  const [phone, setPhone] = useState(admin.phone ?? "");
  const [institution, setInstitution] = useState(admin.institution ?? "");
  const [avatarUrl, setAvatarUrl] = useState(admin.avatarUrl ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          institution: institution.trim(),
          avatarUrl: avatarUrl.trim(),
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Unable to update profile." });
        return;
      }
      setAdmin({
        ...admin,
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        institution: institution.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
      });
      setCurrentPassword("");
      setNewPassword("");
      setFeedback({ type: "success", message: data.message || "Profile updated." });
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminTopHeader
        title="Admin Profile"
        subtitle="Manage your authenticated administrator account details and security."
      />
      <main className="mx-auto w-full max-w-[900px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            {feedback.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4 border-b border-[#EDF2F0] pb-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#087F83] text-xl font-extrabold text-white">
              {admin.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#202B2F]">{admin.fullName}</h2>
              <p className="text-sm text-[#536166]">{admin.email}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FDF3DC] px-2.5 py-0.5 text-xs font-bold text-[#9A6810]">
                <ShieldCheck size={12} /> Platform Admin
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Full Name</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Institution / Organization</label>
              <input value={institution} onChange={(e) => setInstitution(e.target.value)} className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Avatar URL (optional)</label>
              <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            </div>
          </div>

          <div className="border-t border-[#EDF2F0] pt-5">
            <h3 className="text-sm font-bold text-[#202B2F]">Change Password (Optional)</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current Password" className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
              <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (min 8 chars)" className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]" />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#EDF2F0] pt-4">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#06676A] disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Save Changes
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
