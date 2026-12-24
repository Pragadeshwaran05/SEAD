export function getResearcherStatusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("publish") || s.includes("approved") || s.includes("complete")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s.includes("reject")) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s.includes("revision") || s.includes("review") || s.includes("pending")) {
    return "border-[#E5A52E]/50 bg-[#FDF3DC] text-[#9A6810]";
  }
  if (s.includes("active") || s.includes("ongoing") || s.includes("submit")) {
    return "border-[#B9DAD5] bg-[#E4EFEC] text-[#087F83]";
  }
  return "border-gray-200 bg-gray-100 text-gray-600";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
