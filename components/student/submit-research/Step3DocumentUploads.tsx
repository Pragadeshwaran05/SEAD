"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  Paperclip,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  MAX_SUPPORTING_FILES,
  PROPOSAL_MAX_BYTES,
  SUPPORTING_FILE_EXTENSIONS,
  SUPPORTING_MAX_BYTES,
} from "@/lib/research-config";
import type {
  SubmissionDocuments,
  UploadedDocumentMeta,
} from "@/lib/research-types";
import type { StepErrors } from "@/lib/research-validation";

interface Step3Props {
  submissionId?: string;
  documents: SubmissionDocuments;
  errors: StepErrors;
  onDocumentsChange: (docs: SubmissionDocuments) => void;
  onEnsureDraftId: () => Promise<string | null>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function uploadWithProgress(
  file: File,
  category: "proposal" | "supporting",
  submissionId: string | null,
  onProgress: (pct: number) => void
): Promise<UploadedDocumentMeta> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);
    if (submissionId) {
      formData.append("submissionId", submissionId);
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/student/research-submissions/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && parsed.success && parsed.file) {
          onProgress(100);
          resolve(parsed.file as UploadedDocumentMeta);
        } else {
          reject(new Error(parsed.message || "File upload failed."));
        }
      } catch {
        reject(new Error("Unexpected response from upload server."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

export default function Step3DocumentUploads({
  submissionId,
  documents,
  errors,
  onDocumentsChange,
  onEnsureDraftId,
}: Step3Props) {
  const proposalInputRef = useRef<HTMLInputElement | null>(null);
  const supportingInputRef = useRef<HTMLInputElement | null>(null);

  const [proposalDragActive, setProposalDragActive] = useState(false);
  const [supportingDragActive, setSupportingDragActive] = useState(false);

  const [proposalUploadState, setProposalUploadState] = useState<{
    uploading: boolean;
    progress: number;
    fileName: string | null;
    error: string | null;
  }>({
    uploading: false,
    progress: 0,
    fileName: null,
    error: null,
  });

  const [supportingUploadState, setSupportingUploadState] = useState<{
    uploading: boolean;
    progress: number;
    fileName: string | null;
    error: string | null;
  }>({
    uploading: false,
    progress: 0,
    fileName: null,
    error: null,
  });

  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleProposalFile(file: File | undefined) {
    if (!file) return;
    setProposalUploadState({
      uploading: false,
      progress: 0,
      fileName: file.name,
      error: null,
    });

    const isPdf =
      file.name.toLowerCase().endsWith(".pdf") &&
      (!file.type || file.type === "application/pdf");
    if (!isPdf) {
      setProposalUploadState({
        uploading: false,
        progress: 0,
        fileName: null,
        error: "Only PDF files (.pdf) are accepted for the Research Proposal.",
      });
      return;
    }

    if (file.size > PROPOSAL_MAX_BYTES) {
      setProposalUploadState({
        uploading: false,
        progress: 0,
        fileName: null,
        error: "Research Proposal PDF exceeds the 10 MB size limit.",
      });
      return;
    }

    setProposalUploadState({
      uploading: true,
      progress: 0,
      fileName: file.name,
      error: null,
    });

    try {
      const previousFileId = documents.proposalPdf?.fileId ?? null;
      const activeId = submissionId ?? (await onEnsureDraftId());

      const uploaded = await uploadWithProgress(
        file,
        "proposal",
        activeId,
        (pct) => {
          setProposalUploadState((prev) => ({ ...prev, progress: pct }));
        }
      );

      onDocumentsChange({
        ...documents,
        proposalPdf: uploaded,
      });

      if (previousFileId && previousFileId !== uploaded.fileId) {
        await fetch(
          `/api/student/research-submissions/files/${previousFileId}`,
          { method: "DELETE" }
        ).catch(() => {});
      }

      setProposalUploadState({
        uploading: false,
        progress: 100,
        fileName: uploaded.fileName,
        error: null,
      });
    } catch (err) {
      setProposalUploadState({
        uploading: false,
        progress: 0,
        fileName: null,
        error:
          err instanceof Error ? err.message : "Failed to upload Proposal PDF.",
      });
    }
  }

  async function handleRemoveProposal() {
    const fileId = documents.proposalPdf?.fileId;
    if (!fileId || removingId) return;
    setRemovingId(fileId);
    try {
      const res = await fetch(
        `/api/student/research-submissions/files/${fileId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setShowPdfPreview(false);
        onDocumentsChange({
          ...documents,
          proposalPdf: null,
        });
      }
    } finally {
      setRemovingId(null);
    }
  }

  async function handleSupportingFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    const currentCount = documents.supportingFiles.length;
    if (currentCount >= MAX_SUPPORTING_FILES) {
      setSupportingUploadState({
        uploading: false,
        progress: 0,
        fileName: null,
        error: `You can upload at most ${MAX_SUPPORTING_FILES} supporting files.`,
      });
      return;
    }

    const activeId = submissionId ?? (await onEnsureDraftId());
    let updatedSupporting = [...documents.supportingFiles];

    for (const file of Array.from(files)) {
      if (updatedSupporting.length >= MAX_SUPPORTING_FILES) {
        setSupportingUploadState({
          uploading: false,
          progress: 0,
          fileName: null,
          error: `Reached the limit of ${MAX_SUPPORTING_FILES} supporting documents.`,
        });
        break;
      }

      const lower = file.name.toLowerCase();
      const validExt = SUPPORTING_FILE_EXTENSIONS.some((ext) =>
        lower.endsWith(ext)
      );

      if (!validExt) {
        setSupportingUploadState({
          uploading: false,
          progress: 0,
          fileName: null,
          error: `"${file.name}" is not an allowed format (PDF, DOCX, XLSX, CSV, JPG, PNG).`,
        });
        continue;
      }

      if (file.size > SUPPORTING_MAX_BYTES) {
        setSupportingUploadState({
          uploading: false,
          progress: 0,
          fileName: null,
          error: `"${file.name}" exceeds the 10 MB limit.`,
        });
        continue;
      }

      setSupportingUploadState({
        uploading: true,
        progress: 0,
        fileName: file.name,
        error: null,
      });

      try {
        const uploaded = await uploadWithProgress(
          file,
          "supporting",
          activeId,
          (pct) => {
            setSupportingUploadState((prev) => ({ ...prev, progress: pct }));
          }
        );
        updatedSupporting = [...updatedSupporting, uploaded];
        onDocumentsChange({
          ...documents,
          supportingFiles: updatedSupporting,
        });
        setSupportingUploadState({
          uploading: false,
          progress: 100,
          fileName: null,
          error: null,
        });
      } catch (err) {
        setSupportingUploadState({
          uploading: false,
          progress: 0,
          fileName: null,
          error:
            err instanceof Error
              ? err.message
              : `Failed to upload ${file.name}.`,
        });
      }
    }
  }

  async function handleRemoveSupporting(fileId: string) {
    if (removingId) return;
    setRemovingId(fileId);
    try {
      const res = await fetch(
        `/api/student/research-submissions/files/${fileId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        onDocumentsChange({
          ...documents,
          supportingFiles: documents.supportingFiles.filter(
            (f) => f.fileId !== fileId
          ),
        });
      }
    } finally {
      setRemovingId(null);
    }
  }

  const proposal = documents.proposalPdf;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#EDF2F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#202B2F]">
          Step 3: Document Uploads
        </h2>
        <p className="mt-1 text-sm text-[#536166]">
          Upload your mandatory Research Proposal PDF and any optional
          supporting datasets, diagrams, or reference documents.
        </p>
      </div>

      {/* Research Proposal PDF (Mandatory) */}
      <section aria-labelledby="proposal-upload-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="proposal-upload-heading"
            className="text-sm font-bold text-[#202B2F]"
          >
            Research Proposal PDF <span className="text-red-600">*</span>
          </h3>
          <span className="text-xs font-medium text-[#536166]">
            PDF only • Max 10 MB
          </span>
        </div>

        <input
          ref={proposalInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            void handleProposalFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {!proposal ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setProposalDragActive(true);
            }}
            onDragLeave={() => setProposalDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setProposalDragActive(false);
              void handleProposalFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
              proposalDragActive
                ? "border-[#087F83] bg-[#E4EFEC]"
                : "border-[#C4D3CF] bg-[#F8F6F0]/70 hover:border-[#087F83]"
            }`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E4EFEC] text-[#087F83]">
              <UploadCloud size={24} />
            </div>
            <p className="mt-3 text-sm font-bold text-[#202B2F]">
              Drag and drop your Research Proposal PDF here
            </p>
            <p className="mt-1 text-xs text-[#536166]">
              or browse your device to select a `.pdf` file up to 10 MB
            </p>
            <button
              type="button"
              onClick={() => proposalInputRef.current?.click()}
              disabled={proposalUploadState.uploading}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#087F83] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#06676A] disabled:opacity-60"
            >
              Browse PDF File
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#B9DAD5] bg-[#E4EFEC]/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087F83] text-white">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#202B2F]">
                    {proposal.fileName}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#536166]">
                    <span>{formatBytes(proposal.fileSize)}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 size={13} /> Uploaded
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPdfPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#087F83] bg-white px-3 py-1.5 text-xs font-bold text-[#087F83] transition hover:bg-[#E4EFEC]"
                >
                  <Eye size={14} />
                  <span>{showPdfPreview ? "Hide Preview" : "Preview"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => proposalInputRef.current?.click()}
                  disabled={proposalUploadState.uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5E2] bg-white px-3 py-1.5 text-xs font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0]"
                >
                  <RefreshCw size={14} />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemoveProposal()}
                  disabled={removingId === proposal.fileId}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                >
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {showPdfPreview && (
              <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE5E2] bg-white">
                <iframe
                  title={`Preview of ${proposal.fileName}`}
                  src={`/api/student/research-submissions/files/${proposal.fileId}`}
                  className="h-80 w-full"
                />
              </div>
            )}
          </div>
        )}

        {proposalUploadState.uploading && (
          <div className="rounded-xl border border-[#DCE5E2] bg-white p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#202B2F]">
              <span className="truncate">
                Uploading {proposalUploadState.fileName}...
              </span>
              <span className="text-[#087F83]">
                {proposalUploadState.progress}%
              </span>
            </div>
            <progress
              value={proposalUploadState.progress}
              max={100}
              className="sead-progress mt-2"
            />
          </div>
        )}

        {(proposalUploadState.error || errors.proposalPdf) && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle size={15} className="shrink-0" />
            <span>{proposalUploadState.error || errors.proposalPdf}</span>
          </p>
        )}
      </section>

      {/* Supporting Documents (Optional Multiple) */}
      <section
        aria-labelledby="supporting-upload-heading"
        className="space-y-3 border-t border-[#EDF2F0] pt-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="supporting-upload-heading"
            className="text-sm font-bold text-[#202B2F]"
          >
            Supporting Documents{" "}
            <span className="text-xs font-normal text-[#536166]">
              (Optional, up to {MAX_SUPPORTING_FILES} files)
            </span>
          </h3>
          <span className="text-xs font-medium text-[#536166]">
            PDF, DOCX, XLSX, CSV, JPG, PNG • Max 10 MB each
          </span>
        </div>

        <input
          ref={supportingInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.csv,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => {
            void handleSupportingFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setSupportingDragActive(true);
          }}
          onDragLeave={() => setSupportingDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSupportingDragActive(false);
            void handleSupportingFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed p-5 sm:flex-row ${
            supportingDragActive
              ? "border-[#087F83] bg-[#E4EFEC]"
              : "border-[#CBD6D3] bg-[#FFFEFA]"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8EBCF] text-[#76500D]">
              <Paperclip size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-[#202B2F]">
                Attach datasets, figures, or supplementary docs
              </p>
              <p className="text-xs text-[#536166]">
                Drag files here or click Browse to upload multiple supporting
                files.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => supportingInputRef.current?.click()}
            disabled={supportingUploadState.uploading}
            className="shrink-0 rounded-xl border border-[#087F83] bg-white px-4 py-2 text-xs font-bold text-[#087F83] transition hover:bg-[#E4EFEC] disabled:opacity-60"
          >
            Browse Files
          </button>
        </div>

        {supportingUploadState.uploading && (
          <div className="rounded-xl border border-[#DCE5E2] bg-white p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#202B2F]">
              <span className="truncate">
                Uploading {supportingUploadState.fileName}...
              </span>
              <span className="text-[#087F83]">
                {supportingUploadState.progress}%
              </span>
            </div>
            <progress
              value={supportingUploadState.progress}
              max={100}
              className="sead-progress mt-2"
            />
          </div>
        )}

        {supportingUploadState.error && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle size={15} className="shrink-0" />
            <span>{supportingUploadState.error}</span>
          </p>
        )}

        {documents.supportingFiles.length > 0 && (
          <ul className="space-y-2">
            {documents.supportingFiles.map((doc) => (
              <li
                key={doc.fileId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5E2] bg-white px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FileText size={18} className="shrink-0 text-[#087F83]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#202B2F]">
                      {doc.fileName}
                    </p>
                    <p className="text-xs text-[#536166]">
                      {formatBytes(doc.fileSize)} • Uploaded
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/student/research-submissions/files/${doc.fileId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[#DCE5E2] px-2.5 py-1 text-xs font-semibold text-[#087F83] transition hover:bg-[#E4EFEC]"
                  >
                    Open
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleRemoveSupporting(doc.fileId)}
                    disabled={removingId === doc.fileId}
                    aria-label={`Remove ${doc.fileName}`}
                    className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
