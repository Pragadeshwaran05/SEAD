"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, MessageSquareText, Send } from "lucide-react";
import ResearcherTopHeader from "@/components/researcher/ResearcherTopHeader";
import { formatShortDate, getResearcherStatusBadgeClass } from "@/lib/researcher-ui-utils";
import type { ReviewerFeedbackItem } from "@/lib/researcher-types";

export default function ResearcherFeedbackClient() {
  const [items, setItems] = useState<ReviewerFeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/researcher/feedback", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => { if (active && data.success) setItems(data.items ?? []); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function sendResponse(item: ReviewerFeedbackItem) {
    const text = (responses[item.id] ?? "").trim();
    if (!text) return;
    const res = await fetch("/api/researcher/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedbackId: item.id, response: text }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, researcherResponse: text, respondedAt: new Date().toISOString() } : x
        )
      );
      setResponses((prev) => ({ ...prev, [item.id]: "" }));
      setFeedback("Your response was saved.");
    }
  }

  return (
    <>
      <ResearcherTopHeader title="Reviewer Feedback" subtitle="Review peer evaluator comments, revision requests, and submit responses." />
      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {feedback && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={16} /> {feedback}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#DCE5E2] bg-white py-16 text-sm text-[#536166]"><Loader2 size={18} className="animate-spin text-[#087F83]" /> Loading feedback...</div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE5E2] bg-white py-16 text-center"><MessageSquareText size={28} className="mx-auto text-[#087F83]" /><p className="mt-2 font-bold">No reviewer feedback yet</p><p className="mt-1 text-xs text-[#536166]">Reviewer comments on your authorized submissions will appear here.</p></div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <article key={item.id} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-[#202B2F]">{item.paperTitle}</h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getResearcherStatusBadgeClass(item.reviewStatus)}`}>{item.reviewStatus}</span>
                </div>
                <p className="mt-1 text-xs text-[#536166]">By {item.reviewerName} · {formatShortDate(item.feedbackDate)}</p>
                <div className="mt-3 rounded-xl bg-[#F8F6F0] p-4 text-sm text-[#202B2F]">{item.comments}</div>
                {item.revisionRequests && (
                  <p className="mt-2 text-xs font-semibold text-[#9A6810]">Revision Request: {item.revisionRequests}</p>
                )}

                {item.researcherResponse ? (
                  <div className="mt-3 rounded-xl border border-[#B9DAD5] bg-[#E4EFEC]/50 p-3 text-xs">
                    <p className="font-bold text-[#087F83]">Your Response</p>
                    <p className="mt-1 text-[#202B2F]">{item.researcherResponse}</p>
                  </div>
                ) : !item.id.startsWith("subfb-") ? (
                  <div className="mt-3 flex gap-2">
                    <input
                      value={responses[item.id] ?? ""}
                      onChange={(e) => setResponses((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Write a response to the reviewer..."
                      className="h-9 flex-1 rounded-xl border border-[#DCE5E2] px-3 text-xs outline-none focus:border-[#087F83]"
                    />
                    <button type="button" onClick={() => sendResponse(item)} className="inline-flex items-center gap-1 rounded-xl bg-[#087F83] px-4 text-xs font-bold text-white">
                      <Send size={13} /> Respond
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
