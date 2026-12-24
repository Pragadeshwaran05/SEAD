"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, Loader2, Save, Upload } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { useResearcherUser } from "@/components/researcher/ResearcherUserContext";
import type { ResearcherProfileData } from "@/lib/researcher-types";

export default function ResearcherProfileClient() {
  const { researcher, setResearcher } = useResearcherUser();
  const [profile, setProfile] = useState<ResearcherProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [interestsInput, setInterestsInput] = useState("");
  const [domainsInput, setDomainsInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/researcher/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.success || !data.profile) return;
        const p = data.profile as ResearcherProfileData;
        setProfile(p);
        setInterestsInput(p.researchInterests.join(", "));
        setDomainsInput(p.researchDomains.join(", "));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "avatar");
    fd.append("visibility", "public");
    const res = await fetch("/api/researcher/files/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.success) {
      const nextUrl = `/api/researcher/files/${data.file.fileId}`;
      setProfile({ ...profile, avatarUrl: nextUrl });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/researcher/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: profile.fullName,
        phone: profile.phone,
        institution: profile.institution,
        department: profile.department,
        qualifications: profile.qualifications,
        researchInterests: interestsInput,
        researchDomains: domainsInput,
        orcidId: profile.orcidId,
        experience: profile.experience,
        biography: profile.biography,
        avatarUrl: profile.avatarUrl ?? "",
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok && data.success) {
      setResearcher({
        ...researcher,
        fullName: profile.fullName,
        institution: profile.institution || null,
        avatarUrl: profile.avatarUrl,
      });
      setNotice("Profile updated successfully.");
    }
  }

  return (
    <>
      <ResearcherTopHeader title="My Profile" subtitle="Manage your academic identity, ORCID, research interests, and contribution stats." />
      <main className="mx-auto w-full max-w-[1100px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {notice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={16} /> {notice}
          </div>
        )}

        {loading || !profile ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading profile...</div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-[#DCE5E2] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDF2F0] pb-5">
              <div className="flex items-center gap-4">
                {profile.avatarUrl ? (
                  <Image src={profile.avatarUrl} alt={profile.fullName} width={64} height={64} unoptimized className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#E4EFEC]" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#087F83] text-xl font-extrabold text-white">
                    {profile.fullName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-extrabold text-[#202B2F]">{profile.fullName}</h2>
                  <p className="text-sm text-[#536166]">{profile.email}</p>
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#087F83] px-3.5 py-2 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]">
                <Upload size={14} /> Upload Photo
                <input type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                ["Projects", profile.stats.projectsCount],
                ["Papers", profile.stats.papersCount],
                ["Publications", profile.stats.publicationsCount],
                ["Datasets", profile.stats.datasetsCount],
                ["Collaborations", profile.stats.collaborationsCount],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl bg-[#F8F6F0] p-3 text-center">
                  <p className="text-xl font-extrabold text-[#087F83]">{val}</p>
                  <p className="text-[11px] font-semibold text-[#536166]">{label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} placeholder="Full Name" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Phone Number" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={profile.institution} onChange={(e) => setProfile({ ...profile, institution: e.target.value })} placeholder="Institution" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} placeholder="Department" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={profile.qualifications} onChange={(e) => setProfile({ ...profile, qualifications: e.target.value })} placeholder="Academic Qualifications (e.g., Ph.D.)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={profile.orcidId} onChange={(e) => setProfile({ ...profile, orcidId: e.target.value })} placeholder="ORCID ID (0000-0000-0000-0000)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={interestsInput} onChange={(e) => setInterestsInput(e.target.value)} placeholder="Research Interests (comma separated)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <input value={domainsInput} onChange={(e) => setDomainsInput(e.target.value)} placeholder="Research Domains (comma separated)" className="rounded-xl border border-[#DCE5E2] px-3.5 py-2.5 text-sm" />
              <textarea rows={2} value={profile.experience} onChange={(e) => setProfile({ ...profile, experience: e.target.value })} placeholder="Professional Experience" className="rounded-xl border border-[#DCE5E2] p-3 text-sm sm:col-span-2" />
              <textarea rows={3} value={profile.biography} onChange={(e) => setProfile({ ...profile, biography: e.target.value })} placeholder="Biography" className="rounded-xl border border-[#DCE5E2] p-3 text-sm sm:col-span-2" />
            </div>

            <div className="flex justify-end border-t border-[#EDF2F0] pt-4">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#06676A]">
                <Save size={15} /> {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
