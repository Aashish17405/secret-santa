"use client";

import { useEffect } from "react";
import { Lock, X } from "lucide-react";

interface EmailPreviewModalProps {
  open: boolean;
  onClose: () => void;
  eventTitle: string;
  budgetNote: string;
  personalNote: string;
}

export function EmailPreviewModal({
  open,
  onClose,
  eventTitle,
  budgetNote,
  personalNote,
}: EmailPreviewModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const displayTitle = eventTitle.trim() || "Secret Santa 2026";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-preview-heading"
      onClick={onClose}
    >
      <div
        className="atelier-card animate-sheet-up relative max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-gold/35 sm:hidden"
        />

        <div className="mb-4 flex items-center justify-between gap-3 border-b border-gold/20 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
              Fictional Sample Preview
            </p>
            <h2
              id="email-preview-heading"
              className="font-display text-2xl font-semibold text-ivory"
            >
              What Each Participant Receives
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email preview"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/25 text-parchment transition hover:border-gold hover:text-ivory"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mock Gmail Envelope */}
        <div className="overflow-hidden rounded-xl border border-gold/30 bg-[#081510]">
          <div className="border-b border-gold/20 bg-[#10281e] px-4 py-4 text-center sm:px-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-gold">
              ❄ Sealed Holiday Dispatch ❄
            </p>
            <p className="mt-1 font-display text-2xl text-ivory">{displayTitle}</p>
          </div>

          <div className="space-y-4 p-4 text-sm text-parchment sm:p-5">
            <p>
              Dear <strong className="text-ivory">Clara Oswald</strong>{" "}
              <span className="font-mono text-xs text-sage">(sample recipient)</span>,
            </p>
            <p className="leading-relaxed text-parchment/90">
              The sleigh bells have rung and the names have been drawn. Keep this envelope
              strictly confidential — you have been chosen as the Secret Santa for:
            </p>

            <div className="rounded-xl border border-gold/60 bg-[#132c21] px-4 py-5 text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                Your Gift Recipient
              </p>
              <p className="mt-1.5 font-display text-3xl font-bold text-ivory">
                Arthur Pendelton
              </p>
              <span className="mt-2.5 inline-block rounded-full bg-crimson px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ivory">
                Top Secret • For Your Eyes Only
              </span>
            </div>

            {(budgetNote.trim() || personalNote.trim()) && (
              <div className="space-y-1.5 rounded-r-md border-l-2 border-gold bg-white/[0.03] px-3.5 py-2.5 text-xs">
                {budgetNote.trim() && (
                  <p>
                    <strong className="text-gold">Gift Budget:</strong>{" "}
                    {budgetNote.trim()}
                  </p>
                )}
                {personalNote.trim() && (
                  <p className="whitespace-pre-line">
                    <strong className="text-gold">Organizer&apos;s Note:</strong>{" "}
                    {personalNote.trim()}
                  </p>
                )}
              </div>
            )}

            <p className="flex items-start gap-2 text-xs text-sage">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/80" />
              <span>
                Zero-storage guarantee: pairings are drawn in ephemeral memory and
                discarded immediately after sending.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
