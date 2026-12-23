"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Download,
  Eye,
  FileText,
  Folder,
  History,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DOCUMENT_CATEGORIES,
  type SelectedTeamWorkspace,
  type SharedDocumentItem,
} from "@/lib/team-types";
import {
  formatBytes,
  formatTeamDate,
} from "@/components/student/team-collaboration/team-ui-utils";

interface SharedDocumentsTabProps {
  workspace: SelectedTeamWorkspace;
  currentUserId: string;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
  onOpenUploadModal: () => void;
}

export default function SharedDocumentsTab({
  workspace,
  currentUserId,
  onWorkspaceUpdated,
  onOpenUploadModal,
}: SharedDocumentsTabProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [previewDoc, setPreviewDoc] = useState<SharedDocumentItem | null>(null);
  const [historyDoc, setHistoryDoc] = useState<SharedDocumentItem | null>(null);
  const [versionTargetId, setVersionTargetId] = useState<string | null>(null);
  const [uploadingVersion, setUploadingVersion] = useState(false);
  const versionInputRef = useRef<HTMLInputElement | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.documents.filter((d) => {
      const catOk =
        categoryFilter === "All" || d.category === categoryFilter;
      const searchOk =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.uploadedByName.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [workspace.documents, search, categoryFilter]);

  async function handleUploadVersion(file: File | undefined) {
    if (!file || !versionTargetId) return;
    setUploadingVersion(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("documentId", versionTargetId);
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/documents`,
        {
          method: "POST",
          body: form,
        }
      );
      const json = await res.json();
      if (res.ok && json.success && json.workspace) {
        onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      }
    } finally {
      setUploadingVersion(false);
      setVersionTargetId(null);
    }
  }

  async function handleDelete(documentId: string) {
    const res = await fetch(
      `/api/student/teams/${workspace.team.id}/documents?documentId=${documentId}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (res.ok && json.success && json.workspace) {
      onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
    }
  }

  return (
    <section className="space-y-5">
      <input
        ref={versionInputRef}
        type="file"
        accept=".pdf,.docx,.xlsx,.csv,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          void handleUploadVersion(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#202B2F]">
              Shared Documents ({workspace.documents.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#536166]">
              Central repository for {workspace.team.name} research papers,
              datasets, and reports
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white hover:bg-[#06676A]"
          >
            <Upload size={15} />
            <span>Upload Document</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#536166]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087F83]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["All", ...DOCUMENT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? "bg-[#087F83] text-white"
                    : "border border-[#DCE5E2] bg-white text-[#536166] hover:bg-[#F8F6F0]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE5E2] bg-white p-10 text-center shadow-sm">
          <Folder size={28} className="mx-auto text-[#087F83]" />
          <h3 className="mt-3 text-base font-bold text-[#202B2F]">
            No shared documents yet
          </h3>
          <p className="mt-1 text-xs text-[#536166]">
            Upload PDFs, datasets, spreadsheets, or presentations to share them
            securely with your team.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredDocs.map((doc) => {
            const canPreview =
              doc.mimeType === "application/pdf" ||
              doc.mimeType.startsWith("image/");
            const canDelete =
              workspace.isLeader || doc.uploadedByUserId === currentUserId;
            return (
              <article
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E4EFEC] text-[#087F83]">
                        <FileText size={20} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-[#202B2F]">
                          {doc.title}
                        </h3>
                        <p className="truncate text-xs text-[#536166]">
                          {doc.fileName} • {formatBytes(doc.fileSize)}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#F8EBCF] px-2.5 py-0.5 text-[11px] font-bold text-[#76500D]">
                      v{doc.version}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#536166]">
                    <span className="rounded-md bg-[#E4EFEC] px-2 py-0.5 font-semibold text-[#087F83]">
                      {doc.category}
                    </span>
                    <span>Uploaded by {doc.uploadedByName}</span>
                    <span>• {formatTeamDate(doc.updatedAt)}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] px-2.5 py-1.5 text-xs font-bold text-[#202B2F] hover:bg-[#F8F6F0]"
                      >
                        <Eye size={13} />
                        <span>Preview</span>
                      </button>
                    )}

                    <a
                      href={`/api/student/teams/${workspace.team.id}/documents/${doc.fileId}?download=1`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#087F83] px-2.5 py-1.5 text-xs font-bold text-[#087F83] hover:bg-[#E4EFEC]"
                    >
                      <Download size={13} />
                      <span>Download</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setHistoryDoc(doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5E2] px-2.5 py-1.5 text-xs font-semibold text-[#536166] hover:bg-[#F8F6F0]"
                    >
                      <History size={13} />
                      <span>Versions</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={uploadingVersion}
                      onClick={() => {
                        setVersionTargetId(doc.id);
                        versionInputRef.current?.click();
                      }}
                      className="rounded-lg bg-[#F8F6F0] px-2.5 py-1.5 text-xs font-bold text-[#202B2F] ring-1 ring-[#DCE5E2] hover:bg-[#E4EFEC]"
                    >
                      New Version
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(doc.id)}
                        aria-label={`Delete ${doc.title}`}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="flex h-[80vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] px-5 py-3.5">
              <p className="truncate text-sm font-extrabold text-[#202B2F]">
                {previewDoc.title} ({previewDoc.fileName})
              </p>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 bg-[#F8F6F0] p-3">
              {previewDoc.mimeType.startsWith("image/") ? (
                <Image
                  src={`/api/student/teams/${workspace.team.id}/documents/${previewDoc.fileId}`}
                  alt={previewDoc.title}
                  width={900}
                  height={600}
                  unoptimized
                  className="mx-auto max-h-full w-auto rounded-xl object-contain"
                />
              ) : (
                <iframe
                  title={previewDoc.title}
                  src={`/api/student/teams/${workspace.team.id}/documents/${previewDoc.fileId}`}
                  className="h-full w-full rounded-xl bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {historyDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#EDF2F0] pb-3">
              <h3 className="text-base font-extrabold text-[#202B2F]">
                Version History
              </h3>
              <button
                type="button"
                onClick={() => setHistoryDoc(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-xs font-bold text-[#087F83]">
              {historyDoc.title}
            </p>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {[...historyDoc.versions].reverse().map((v) => (
                <li
                  key={v.version}
                  className="flex items-center justify-between rounded-xl border border-[#EDF2F0] bg-[#F8F6F0] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#202B2F]">
                      Version {v.version} – {v.fileName}
                    </p>
                    <p className="text-[#536166]">
                      {v.uploadedByName} • {formatTeamDate(v.uploadedAt)}
                    </p>
                  </div>
                  <a
                    href={`/api/student/teams/${workspace.team.id}/documents/${v.fileId}?download=1`}
                    className="font-bold text-[#087F83] hover:underline"
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
