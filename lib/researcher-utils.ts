import { ObjectId, type Document } from "mongodb";
import type { FileAttachmentMeta } from "@/lib/researcher-types";

export function rStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

export function rStrOrNull(val: unknown): string | null {
  if (typeof val === "string" && val.trim()) return val.trim();
  if (val instanceof ObjectId) return val.toString();
  return null;
}

export function rIsoOrNull(val: unknown): string | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return null;
}

export function rObjId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export function userIdCandidates(userId: string): Array<ObjectId | string> {
  return ObjectId.isValid(userId) ? [new ObjectId(userId), userId] : [userId];
}

export function parseKeywords(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input
      .map((item) => rStr(item))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof input === "string") {
    return input
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

export function mapFileMeta(raw: unknown): FileAttachmentMeta | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const fileId = rStr(r.fileId);
  if (!fileId) return null;
  const cat = rStr(r.category);
  const validCat: FileAttachmentMeta["category"] =
    cat === "paper_pdf" ||
    cat === "dataset" ||
    cat === "collaboration_doc" ||
    cat === "avatar"
      ? cat
      : "project_doc";
  return {
    fileId,
    fileName: rStr(r.fileName) || "document",
    fileSize: typeof r.fileSize === "number" ? r.fileSize : 0,
    mimeType: rStr(r.mimeType) || "application/octet-stream",
    category: validCat,
    uploadedAt: rIsoOrNull(r.uploadedAt) ?? new Date().toISOString(),
  };
}

export function mapDocumentList(raw: unknown): FileAttachmentMeta[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(mapFileMeta)
    .filter((item): item is FileAttachmentMeta => item !== null);
}

export function researcherProjectAccessFilter(userId: string) {
  const candidates = userIdCandidates(userId);
  return {
    $or: [
      { ownerId: { $in: candidates } },
      { creatorId: { $in: candidates } },
      { studentId: { $in: candidates } },
      { userId: { $in: candidates } },
      { memberIds: { $in: candidates } },
    ],
  };
}

export function isProjectOwner(doc: Document, userId: string): boolean {
  const owner =
    rStrOrNull(doc.ownerId) ??
    rStrOrNull(doc.creatorId) ??
    rStrOrNull(doc.studentId) ??
    rStrOrNull(doc.userId);
  return owner === userId;
}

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
