"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LogOut, Save } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { useResearcherUser } from "@/components/researcher/ResearcherUserContext";
import type { ResearcherSettingsData } from "@/lib/researcher-types";

export default function ResearcherSettingsClient() {
  const router = useRouter();
  const { researcher } = useResearcherUser();
  const [settings, setSettings] = useState<ResearcherSettingsData | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/researcher/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => { if (active && data.success) setSettings(data.settings); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/researcher/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/researcher/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    setFeedback({ type: res.ok ? "success" : "error", message: data.message });
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <ResearcherTopHeader title="Settings" subtitle="Manage account security, notification preferences, and profile visibility." />
      <main className="mx-auto w-full max-w-[960px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {feedback.message}
          </div>
        )}

        <section className="rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#202B2F]">Account Information</h2>
          <p className="mt-1 text-sm text-[#536166]">{researcher.fullName} · {researcher.email}</p>
        </section>

        <form onSubmit={changePassword} className="space-y-4 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#202B2F]">Change Password</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current Password" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
            <input required type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (min 8 chars)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-xs font-bold text-white">
            <Save size={14} /> Update Password
          </button>
        </form>

        {loading || !settings ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#536166]"><Loader2 size={16} className="animate-spin text-[#087F83]" /> Loading preferences...</div>
        ) : (
          <form onSubmit={savePreferences} className="space-y-4 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#202B2F]">Notification &amp; Privacy Preferences</h2>
            <div className="space-y-2.5">
              {(
                [
                  ["emailNotifications", "Email Notifications"],
                  ["collaborationAlerts", "Collaboration Invitations & Alerts"],
                  ["reviewerAlerts", "Reviewer Feedback & Status Updates"],
                  ["deadlineReminders", "Project Deadline Reminders"],
                  ["showEmailPublicly", "Show Email on Researcher Profile"],
                  ["showOrcidPublicly", "Display ORCID Publicly"],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F8F6F0] px-4 py-3 text-sm font-medium text-[#202B2F]">
                  <span>{label}</span>
                  <input type="checkbox" checked={Boolean(settings[field])} onChange={(e) => setSettings({ ...settings, [field]: e.target.checked })} className="h-4 w-4 accent-[#087F83]" />
                </label>
              ))}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#536166]">Profile Visibility</label>
              <select value={settings.profileVisibility} onChange={(e) => setSettings({ ...settings, profileVisibility: e.target.value as ResearcherSettingsData["profileVisibility"] })} className="rounded-xl border border-[#DCE5E2] px-3 py-2 text-sm">
                <option value="public">Public (All Verified SEAD Users)</option>
                <option value="institution">Institution Only</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F0] pt-4">
              <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700">
                <LogOut size={14} /> Logout
              </button>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-xs font-bold text-white">
                <Save size={14} /> Save Preferences
              </button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
