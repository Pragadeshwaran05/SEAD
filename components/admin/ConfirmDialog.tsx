"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "primary" | "danger" | "warning";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  variant = "primary",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const iconClass =
    variant === "danger"
      ? "bg-red-50 text-red-600"
      : variant === "warning"
      ? "bg-[#FDF3DC] text-[#9A6810]"
      : "bg-[#E4EFEC] text-[#087F83]";

  const confirmClass =
    variant === "danger"
      ? "bg-red-600 hover:bg-red-700 text-white"
      : variant === "warning"
      ? "bg-[#E5A52E] hover:bg-[#D4941E] text-[#202B2F]"
      : "bg-[#087F83] hover:bg-[#06676A] text-white";

  return (
    <dialog
      ref={dialogRef}
      onClose={onCancel}
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onCancel();
      }}
      onClick={(e) => {
        if (
          !loading &&
          panelRef.current &&
          !panelRef.current.contains(e.target as Node)
        ) {
          onCancel();
        }
      }}
      className="admin-modal-dialog"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        ref={panelRef}
        className="mx-auto max-w-md overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 p-6 pb-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
            >
              {variant === "primary" ? (
                <CheckCircle2 size={22} />
              ) : (
                <AlertTriangle size={22} />
              )}
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base font-bold text-[#202B2F]"
              >
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#536166]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1 text-[#7A8A90] transition hover:bg-[#F8F6F0] hover:text-[#202B2F] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#EDF2F0] bg-[#F8F6F0] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl border border-[#DCE5E2] bg-white px-4 py-2 text-sm font-semibold text-[#202B2F] transition hover:bg-[#F8F6F0] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition disabled:opacity-60 ${confirmClass}`}
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
