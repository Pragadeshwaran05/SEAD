"use client";

import { useEffect, useState } from "react";
import { Award, Download, ExternalLink, Loader2, Search } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate } from "@/lib/researcher-ui-utils";
import type { ResearcherPublicationItem } from "@/lib/researcher-types";

export default function ResearcherPublicationsClient({ domains }: { domains: string[] }) {
  const [items, setItems] = useState<ResearcherPublicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("all");

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (domain !== "all") params.set("domain", domain);
      fetch(`/api/researcher/publications?${params.toString()}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => { if (active && data.success) setItems(data.items ?? []); })
        .finally(() => { if (active) setLoading(false); });
    }, 180);
    return () => { active = false; clearTimeout(t); };
  }, [query, domain]);

  return (
    <>
      <ResearcherTopHeader
        title="My Publications"
        subtitle="Verified papers published through the approved SEAD publication workflow."
      />
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#536166]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, authors, journal, DOI..." className="h-10 w-full rounded-xl border border-[#DCE5E2] bg-[#F8F6F0]/80 pl-9 pr-3 text-sm outline-none focus:border-[#087F83]" />
          </div>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className="h-10 rounded-xl border border-[#DCE5E2] bg-white px-3 text-sm outline-none focus:border-[#087F83]">
            <option value="all">All Domains</option>
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]">
            <Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading publications...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE5E2] bg-white py-16 text-center shadow-sm">
            <Award size={30} className="mx-auto text-[#E5A52E]" />
            <p className="mt-3 text-base font-bold text-[#202B2F]">No verified publications yet</p>
            <p className="mt-1 text-xs text-[#536166]">Papers appear here only after completing the approved review &amp; publication workflow.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {items.map((pub) => (
              <article key={pub.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <span className="rounded-full bg-[#E4EFEC] px-2.5 py-0.5 text-[11px] font-bold text-[#087F83]">{pub.domain}</span>
                <h2 className="mt-3 text-base font-extrabold text-[#202B2F]">{pub.title}</h2>
                <p className="mt-1 text-xs text-[#536166]">{pub.authors}</p>
                <p className="mt-2 text-xs text-[#202B2F]">
                  <strong>Venue:</strong> {pub.journal} · <strong>Published:</strong> {formatShortDate(pub.publicationDate)}
                </p>
                {pub.doi && <p className="mt-1 font-mono text-xs text-[#536166]">DOI: {pub.doi}</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#EDF2F0] pt-3">
                  {pub.publicationUrl && (
                    <a href={pub.publicationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#087F83] px-3 py-1.5 text-xs font-bold text-white">
                      <ExternalLink size={13} /> Open Publication
                    </a>
                  )}
                  {pub.fileId && (
                    <a href={`/api/researcher/files/${pub.fileId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] px-3 py-1.5 text-xs font-bold text-[#202B2F]">
                      <Download size={13} /> Download PDF
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
