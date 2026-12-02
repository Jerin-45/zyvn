import { AlertTriangle, X } from "lucide-react";

export function ConfirmModal({
  open,
  title = "Confirm Action",
  message,
  confirmLabel = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={() => !loading && onCancel()}
      />
      <div className="relative z-10 w-full max-w-md border border-[#E0E0E0] bg-white p-6 text-[#111111] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#E2E2E2] bg-[#F5F5F5] text-[#111111]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-2xl text-[#111111]">{title}</h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 text-[#666666] hover:text-[#111111]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#4A4A4A]">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#ECECEC] pt-4">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="zyvn-btn border border-[#D4D4D4] bg-white px-5 py-2.5 text-xs tracking-[0.16em] text-[#111111] uppercase hover:border-[#111111] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="zyvn-btn border border-[#111111] bg-[#111111] px-5 py-2.5 text-xs font-medium tracking-[0.16em] text-white uppercase hover:bg-[#2A2A2A] disabled:opacity-50"
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
