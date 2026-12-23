"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import AdminTopHeader from "@/components/admin/AdminTopHeader";
import type { AdminSettingsData } from "@/lib/admin-types";

export default function AdminSettingsClient() {
  const [settings, setSettings] = useState<AdminSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) setSettings(data.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.message || "Failed to save settings." });
        return;
      }
      setSettings(data.settings);
      setFeedback({ type: "success", message: "System settings saved to MongoDB." });
    } catch {
      setFeedback({ type: "error", message: "Network error." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AdminTopHeader
        title="System Settings"
        subtitle="Configure platform-wide registration, review workflow, and upload policies."
      />
      <main className="mx-auto w-full max-w-[960px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
            {feedback.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
            {feedback.message}
          </div>
        )}

        {loading || !settings ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-20 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Platform Name</label>
                <input
                  value={settings.platformName}
                  onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                  className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Support Email</label>
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Max Upload Size (MB)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={settings.maxUploadSizeMb}
                  onChange={(e) => setSettings({ ...settings, maxUploadSizeMb: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#536166]">Default Submission Notice</label>
              <textarea
                rows={3}
                value={settings.defaultSubmissionNotice}
                onChange={(e) => setSettings({ ...settings, defaultSubmissionNotice: e.target.value })}
                className="w-full rounded-xl border border-[#DCE5E2] p-3 text-sm outline-none focus:border-[#087F83]"
              />
            </div>

            <div className="space-y-3 border-t border-[#EDF2F0] pt-5">
              {(
                [
                  ["allowSelfRegistration", "Allow Self Registration", "Let students, mentors, and colleges create new accounts."],
                  ["requireEmailVerification", "Require Email Verification", "Require verification before newly registered accounts submit proposals."],
                  ["autoAssignReviewers", "Auto-Assign Reviewers", "Suggest reviewers automatically based on research domain."],
                  ["maintenanceMode", "Maintenance Mode", "Temporarily restrict non-admin platform operations."],
                ] as const
              ).map(([field, label, desc]) => (
                <label key={field} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl bg-[#F8F6F0]/70 p-4">
                  <div>
                    <p className="text-sm font-bold text-[#202B2F]">{label}</p>
                    <p className="text-xs text-[#536166]">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[field])}
                    onChange={(e) => setSettings({ ...settings, [field]: e.target.checked })}
                    className="mt-1 h-4 w-4 accent-[#087F83]"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F0] pt-4">
              <p className="text-xs text-[#7A8A90]">
                {settings.updatedAt
                  ? `Last updated ${new Date(settings.updatedAt).toLocaleString()}${
                      settings.updatedByName ? ` by ${settings.updatedByName}` : ""
                    }`
                  : "Using default configuration"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#06676A] disabled:opacity-60"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save Settings
              </button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
