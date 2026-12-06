"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Eye,
  EyeOff,
  Gift,
  HelpCircle,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  XCircle,
} from "lucide-react";
import type {
  PostSendAudit,
  PreSendAudit,
  SanitizedDispatchStatus,
} from "@/lib/secret-santa";
import {
  parseBulkParticipants,
  validateParticipants,
  type ParticipantInput,
} from "@/lib/validation";
import { EmailPreviewModal } from "./EmailPreviewModal";
import { SecretCycleWreath } from "./SecretCycleWreath";

interface DispatchResult {
  ok: boolean;
  senderMasked?: string;
  preSendAudit?: PreSendAudit;
  postSendAudit?: PostSendAudit;
  statuses?: SanitizedDispatchStatus[];
  dispatchedAt?: string;
  error?: string;
}

const INITIAL_GUESTS: ParticipantInput[] = [
  { id: "guest-1", name: "", email: "" },
  { id: "guest-2", name: "", email: "" },
  { id: "guest-3", name: "", email: "" },
];

function CornerFiligree() {
  return (
    <div aria-hidden="true" className="pointer-events-none">
      <span className="absolute left-2.5 top-2.5 h-3 w-3 rounded-tl-sm border-l border-t border-gold/45" />
      <span className="absolute right-2.5 top-2.5 h-3 w-3 rounded-tr-sm border-r border-t border-gold/45" />
      <span className="absolute bottom-2.5 left-2.5 h-3 w-3 rounded-bl-sm border-b border-l border-gold/45" />
      <span className="absolute bottom-2.5 right-2.5 h-3 w-3 rounded-br-sm border-b border-r border-gold/45" />
    </div>
  );
}

function WaxSealEmblem({ spinning = false }: { spinning?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={`h-6 w-6 shrink-0 ${spinning ? "animate-spin" : ""}`}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        fill="none"
        stroke="rgba(239, 208, 147, 0.72)"
        strokeWidth="1.5"
        strokeDasharray="3 2.5"
      />
      <path
        d="M24 9v30M11 16.5l26 15M37 16.5l-26 15"
        stroke="#f8f2e6"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="3.2" fill="#efd093" />
    </svg>
  );
}

export function SecretSantaAtelier() {
  const nextIdCounter = useRef(4);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dispatchDeskRef = useRef<HTMLDivElement | null>(null);
  const certificateRef = useRef<HTMLElement | null>(null);

  const [participants, setParticipants] = useState<ParticipantInput[]>(INITIAL_GUESTS);
  const [quickName, setQuickName] = useState("");
  const [quickEmail, setQuickEmail] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  // Optional festive letterpress details
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState("Winter Solstice Secret Santa");
  const [budgetNote, setBudgetNote] = useState("");
  const [personalNote, setPersonalNote] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  // Ephemeral Gmail SMTP credentials (React memory only — never stored)
  const [envSmtp, setEnvSmtp] = useState<{
    checked: boolean;
    configured: boolean;
    maskedEmail?: string;
  }>({ checked: false, configured: false });
  const [gmailUser, setGmailUser] = useState("");
  const [gmailAppPassword, setGmailAppPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showAppPasswordHelp, setShowAppPasswordHelp] = useState(false);

  const [verifyingSmtp, setVerifyingSmtp] = useState(false);
  const [smtpVerifiedState, setSmtpVerifiedState] = useState<{
    status: "idle" | "verified" | "error";
    message?: string;
  }>({ status: "idle" });

  // Confirmation & Dispatch state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchStage, setDispatchStage] = useState<string>("");
  const [dispatchResult, setDispatchResult] = useState<DispatchResult | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/smtp-status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { envConfigured?: boolean; maskedEmail?: string }) => {
        if (!active) return;
        setEnvSmtp({
          checked: true,
          configured: Boolean(data.envConfigured),
          maskedEmail: data.maskedEmail,
        });
      })
      .catch(() => {
        if (!active) return;
        setEnvSmtp({ checked: true, configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const validation = useMemo(() => validateParticipants(participants), [participants]);

  const passedCheckCount = useMemo(() => {
    const c = validation.checks;
    return [
      c.minimumCountMet,
      c.allNamesPresent,
      c.allEmailsValid,
      c.allEmailsUnique && validation.participantCount > 0,
      c.allNamesUnique && validation.participantCount > 0,
    ].filter(Boolean).length;
  }, [validation]);

  const hasFormCreds =
    gmailUser.trim().length > 0 && gmailAppPassword.replace(/\s+/g, "").length > 0;
  const hasAnySmtpCreds = hasFormCreds || envSmtp.configured;

  const generateNextId = () => {
    const id = `guest-${nextIdCounter.current}`;
    nextIdCounter.current += 1;
    return id;
  };

  const handleQuickAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = quickName.trim();
    const cleanEmail = quickEmail.trim();
    if (!cleanName && !cleanEmail) return;

    setParticipants((prev) => {
      const emptyIndex = prev.findIndex(
        (row) => row.name.trim() === "" && row.email.trim() === ""
      );
      if (emptyIndex !== -1) {
        const next = [...prev];
        next[emptyIndex] = {
          ...next[emptyIndex],
          name: cleanName,
          email: cleanEmail,
        };
        return next;
      }
      return [...prev, { id: generateNextId(), name: cleanName, email: cleanEmail }];
    });

    setQuickName("");
    setQuickEmail("");
    setDispatchResult(null);
    nameInputRef.current?.focus();
  };

  const handleAddBlankRow = () => {
    setParticipants((prev) => [...prev, { id: generateNextId(), name: "", email: "" }]);
    setDispatchResult(null);
  };

  const handleUpdateRow = (id: string, field: "name" | "email", value: string) => {
    setParticipants((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    setDispatchResult(null);
  };

  const handleRemoveRow = (id: string) => {
    setParticipants((prev) => {
      if (prev.length <= 1) {
        return [{ id: generateNextId(), name: "", email: "" }];
      }
      return prev.filter((row) => row.id !== id);
    });
    setDispatchResult(null);
  };

  const handleBulkImport = () => {
    const parsed = parseBulkParticipants(bulkText);
    if (parsed.length === 0) {
      setBulkFeedback(
        'No valid "Name, email@domain.com" lines found. Try one guest per line.'
      );
      return;
    }

    setParticipants((prev) => {
      const nonEmpty = prev.filter(
        (row) => row.name.trim() !== "" || row.email.trim() !== ""
      );
      const imported = parsed.map((item) => ({
        id: generateNextId(),
        name: item.name,
        email: item.email,
      }));
      return [...nonEmpty, ...imported];
    });

    setBulkText("");
    setBulkFeedback(`Imported ${parsed.length} guest${parsed.length === 1 ? "" : "s"}.`);
    setBulkOpen(false);
    setDispatchResult(null);
  };

  const handleVerifySmtp = async () => {
    setVerifyingSmtp(true);
    setSmtpVerifiedState({ status: "idle" });
    try {
      const res = await fetch("/api/verify-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gmailUser: gmailUser.trim() || undefined,
          gmailAppPassword: gmailAppPassword.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        maskedEmail?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setSmtpVerifiedState({
          status: "verified",
          message: `Connected to Gmail SMTP as ${data.maskedEmail}`,
        });
      } else {
        setSmtpVerifiedState({
          status: "error",
          message: data.error ?? "Could not verify Gmail SMTP credentials.",
        });
      }
    } catch {
      setSmtpVerifiedState({
        status: "error",
        message: "Network error while checking Gmail SMTP.",
      });
    } finally {
      setVerifyingSmtp(false);
    }
  };

  const handleDispatch = async () => {
    setConfirmOpen(false);
    setDispatching(true);
    setDispatchResult(null);
    setDispatchStage("Verifying Gmail SMTP & auditing uniqueness...");

    const stageTimer = window.setTimeout(() => {
      setDispatchStage("Drawing unbiased cycle & sealing individual envelopes...");
    }, 800);

    try {
      const res = await fetch("/api/send-santa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participants,
          smtp: hasFormCreds
            ? {
                gmailUser: gmailUser.trim(),
                gmailAppPassword: gmailAppPassword.trim(),
              }
            : undefined,
          eventTitle: eventTitle.trim() || undefined,
          budgetNote: budgetNote.trim() || undefined,
          personalNote: personalNote.trim() || undefined,
        }),
      });

      const data = (await res.json()) as DispatchResult;
      setDispatchResult(data);
      window.setTimeout(() => {
        certificateRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    } catch {
      setDispatchResult({
        ok: false,
        error:
          "Failed to reach the dispatch endpoint. Check if the app server is running.",
      });
    } finally {
      window.clearTimeout(stageTimer);
      setDispatching(false);
      setDispatchStage("");
    }
  };

  const handleResetAll = () => {
    setParticipants([
      { id: generateNextId(), name: "", email: "" },
      { id: generateNextId(), name: "", email: "" },
      { id: generateNextId(), name: "", email: "" },
    ]);
    setDispatchResult(null);
    setConfirmOpen(false);
  };

  const scrollToDispatchDesk = () => {
    dispatchDeskRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const canDispatch = validation.isValid && hasAnySmtpCreds && !dispatching;

  return (
    <>
      <div className="relative z-10 mx-auto w-full max-w-[1260px] px-4 pb-32 pt-1 sm:px-6 lg:px-10 lg:pb-20">
        {/* Editorial Asymmetric Masthead */}
        <header className="mb-6 flex flex-col gap-5 border-b border-gold/25 pb-6 sm:mb-8 sm:pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-pine-surface/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-gold sm:text-[11px]">
              <Sparkles className="h-3.5 w-3.5 text-gold-bright" />
              <span>Nocturne Yuletide Atelier • Ephemeral Draw</span>
            </div>
            <h1 className="font-display text-[2.35rem] font-semibold leading-[1.06] tracking-tight text-ivory sm:text-5xl lg:text-[3.5rem] lg:leading-[1.03]">
              Secret Santa{" "}
              <span className="italic font-medium text-gold-bright">Sealed Dispatch</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-parchment sm:text-base">
              Enter your gift circle below. Pairings are drawn in volatile memory with
              mathematical inclusion &amp; uniqueness checks, emailed individually via
              your Gmail SMTP, and wiped immediately—never stored anywhere.
            </p>
          </div>

          {/* Zero-storage & preview actions */}
          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gold/25 bg-pine-surface/85 px-3.5 py-2 text-xs text-parchment">
              <Lock className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span>Zero DB • Zero LocalStorage</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gold/40 bg-pine-elevated/85 px-4 py-2 text-xs font-medium text-gold-bright transition hover:border-gold hover:bg-pine-elevated"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Preview Sample Email</span>
            </button>
          </div>
        </header>

        {/* Main Asymmetric Split Atelier Desk */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7">
          {/* LEFT COLUMN (7/12): Guest Ledger & Letterpress Options */}
          <section className="space-y-6 lg:col-span-7" aria-label="Participant Ledger">
            {/* Quick-Add & Bulk Import Card */}
            <div className="atelier-card rounded-2xl p-4 sm:p-6">
              <CornerFiligree />

              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ivory sm:text-[1.7rem]">
                    Guest Ledger
                  </h2>
                  <p className="text-xs text-sage">
                    Minimum 3 guests. Every email and display name must be unique.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setBulkOpen((v) => !v);
                      setBulkFeedback(null);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-gold/25 bg-pine-input/80 px-3.5 py-2 text-xs font-medium text-parchment transition hover:border-gold/60 hover:text-ivory"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5 text-gold" />
                    <span>{bulkOpen ? "Hide Paste" : "Paste List"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddBlankRow}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-gold/35 bg-pine-elevated px-3.5 py-2 text-xs font-medium text-gold-bright transition hover:border-gold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Blank Row</span>
                  </button>
                </div>
              </div>

              {/* Quick-Add Single Participant Bar */}
              <form
                onSubmit={handleQuickAdd}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-gold/20 bg-pine-input/75 p-3 sm:grid-cols-[1fr_1.2fr_auto]"
              >
                <div>
                  <label htmlFor="quick-name" className="sr-only">
                    Participant name
                  </label>
                  <input
                    id="quick-name"
                    ref={nameInputRef}
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="Guest name (e.g. Clara)"
                    className="min-h-[44px] w-full rounded-lg border border-gold/20 bg-pine-surface/90 px-3 py-2 text-base text-ivory placeholder:text-sage/65 focus:border-gold focus:outline-none sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="quick-email" className="sr-only">
                    Participant email
                  </label>
                  <input
                    id="quick-email"
                    type="email"
                    inputMode="email"
                    value={quickEmail}
                    onChange={(e) => setQuickEmail(e.target.value)}
                    placeholder="clara@gmail.com"
                    className="min-h-[44px] w-full rounded-lg border border-gold/20 bg-pine-surface/90 px-3 py-2 font-mono text-base text-ivory placeholder:text-sage/65 focus:border-gold focus:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-pine-deep transition hover:bg-gold-bright"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Add Guest</span>
                </button>
              </form>

              {/* Collapsible Bulk Paste Drawer */}
              {bulkOpen && (
                <div className="animate-card-enter mt-3 rounded-xl border border-gold/30 bg-pine-input/90 p-3.5">
                  <label
                    htmlFor="bulk-paste-input"
                    className="mb-1.5 block text-xs font-medium text-gold-bright"
                  >
                    Paste one guest per line (e.g.{" "}
                    <code className="font-mono text-parchment">
                      Maya Lin, maya@gmail.com
                    </code>{" "}
                    or{" "}
                    <code className="font-mono text-parchment">
                      Maya Lin &lt;maya@gmail.com&gt;
                    </code>
                    )
                  </label>
                  <textarea
                    id="bulk-paste-input"
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={
                      "Maya Lin, maya@gmail.com\nLiam Patel, liam@gmail.com\nSofia Rossi, sofia@gmail.com"
                    }
                    className="w-full rounded-lg border border-gold/20 bg-pine-surface p-3 font-mono text-base text-ivory placeholder:text-sage/55 focus:border-gold focus:outline-none sm:text-xs"
                  />
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs text-sage">
                      {bulkFeedback ?? "Duplicates will be flagged automatically."}
                    </span>
                    <button
                      type="button"
                      onClick={handleBulkImport}
                      className="min-h-[44px] rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-pine-deep transition hover:bg-gold-bright"
                    >
                      Import Guests
                    </button>
                  </div>
                </div>
              )}

              {/* Mobile-First Place-Card Roster List */}
              <div className="mt-5 space-y-3">
                {participants.map((person, index) => {
                  const rowError = validation.rowErrors[person.id];
                  const hasContent =
                    person.name.trim().length > 0 || person.email.trim().length > 0;
                  const rowValid = hasContent && !rowError;
                  const labelNumber = String(index + 1).padStart(2, "0");

                  return (
                    <div
                      key={person.id}
                      className={`animate-card-enter rounded-xl border p-3 transition ${
                        rowError && hasContent
                          ? "border-crimson-bright/65 bg-crimson/10"
                          : rowValid
                            ? "border-gold/30 bg-pine-input/65"
                            : "border-gold/15 bg-pine-input/40"
                      }`}
                    >
                      {/* Mobile card header (hidden on sm+, where it becomes inline row) */}
                      <div className="mb-2 flex items-center justify-between sm:hidden">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-medium ${
                              rowValid
                                ? "border-gold/55 bg-gold/15 text-gold-bright"
                                : "border-gold/20 bg-pine-surface text-sage"
                            }`}
                          >
                            {labelNumber}
                          </span>
                          <span className="font-mono text-[11px] uppercase tracking-wider text-sage">
                            {rowValid
                              ? "Ready"
                              : rowError && hasContent
                                ? "Needs Attention"
                                : `Guest ${labelNumber}`}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveRow(person.id)}
                          aria-label={`Remove guest ${index + 1}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-sage transition hover:bg-crimson/20 hover:text-ivory"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Responsive inputs row */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[auto_1fr_1.25fr_auto] sm:items-center">
                        {/* Desktop ornament tag */}
                        <div
                          className={`hidden h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-medium sm:flex ${
                            rowValid
                              ? "border-gold/55 bg-gold/15 text-gold-bright"
                              : "border-gold/20 bg-pine-surface text-sage"
                          }`}
                        >
                          {labelNumber}
                        </div>

                        <input
                          type="text"
                          aria-label={`Guest ${index + 1} name`}
                          value={person.name}
                          onChange={(e) =>
                            handleUpdateRow(person.id, "name", e.target.value)
                          }
                          placeholder="Full name"
                          className="min-h-[44px] w-full rounded-lg border border-gold/10 bg-pine-surface/80 px-3 py-2 text-base text-ivory placeholder:text-sage/50 focus:border-gold/60 focus:outline-none sm:text-sm"
                        />

                        <input
                          type="email"
                          inputMode="email"
                          aria-label={`Guest ${index + 1} email`}
                          value={person.email}
                          onChange={(e) =>
                            handleUpdateRow(person.id, "email", e.target.value)
                          }
                          placeholder="email@gmail.com"
                          className="min-h-[44px] w-full rounded-lg border border-gold/10 bg-pine-surface/80 px-3 py-2 font-mono text-base text-ivory placeholder:text-sage/50 focus:border-gold/60 focus:outline-none sm:text-sm"
                        />

                        {/* Desktop delete button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(person.id)}
                          aria-label={`Remove guest ${index + 1}`}
                          className="hidden h-11 w-11 items-center justify-center rounded-xl text-sage transition hover:bg-crimson/20 hover:text-ivory sm:flex"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {hasContent && rowError && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#ff9aa2] sm:pl-12">
                          {rowError.nameError && <span>• {rowError.nameError}</span>}
                          {rowError.emailError && <span>• {rowError.emailError}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Letterpress Card Details */}
            <div className="atelier-card rounded-2xl p-4 sm:p-6">
              <button
                type="button"
                onClick={() => setDetailsOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-pine-elevated text-gold">
                    <Gift className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ivory sm:text-2xl">
                      Invitation Letterpress Details
                    </h2>
                    <p className="text-xs text-sage">
                      Optional exchange title, gift budget, and note inside each email
                    </p>
                  </div>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/20 text-gold">
                  {detailsOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {detailsOpen && (
                <div className="animate-card-enter mt-4 space-y-3 border-t border-gold/15 pt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="event-title"
                        className="mb-1 block text-xs font-medium text-parchment"
                      >
                        Exchange Title
                      </label>
                      <input
                        id="event-title"
                        type="text"
                        maxLength={100}
                        value={eventTitle}
                        onChange={(e) => setEventTitle(e.target.value)}
                        placeholder="Winter Solstice Secret Santa"
                        className="min-h-[44px] w-full rounded-lg border border-gold/20 bg-pine-input px-3 py-2 text-base text-ivory focus:border-gold focus:outline-none sm:text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="budget-note"
                        className="mb-1 block text-xs font-medium text-parchment"
                      >
                        Suggested Gift Budget (optional)
                      </label>
                      <input
                        id="budget-note"
                        type="text"
                        maxLength={80}
                        value={budgetNote}
                        onChange={(e) => setBudgetNote(e.target.value)}
                        placeholder="e.g. ₹1,000 or $25"
                        className="min-h-[44px] w-full rounded-lg border border-gold/20 bg-pine-input px-3 py-2 text-base text-ivory placeholder:text-sage/55 focus:border-gold focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="personal-note"
                      className="mb-1 block text-xs font-medium text-parchment"
                    >
                      Note from Organizer (optional)
                    </label>
                    <textarea
                      id="personal-note"
                      rows={2}
                      maxLength={500}
                      value={personalNote}
                      onChange={(e) => setPersonalNote(e.target.value)}
                      placeholder="e.g. Gift exchange happens on Dec 24 at 7 PM! Wrap with a clue."
                      className="w-full rounded-lg border border-gold/20 bg-pine-input px-3 py-2 text-base text-ivory placeholder:text-sage/55 focus:border-gold focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN (5/12): Pre-Flight Validation, Gmail SMTP Courier & Seal Dispatch */}
          <aside
            ref={dispatchDeskRef}
            className="space-y-6 lg:sticky lg:top-6 lg:col-span-5"
          >
            {/* 1. Pre-Send Integrity Ledger with Live Yuletide Cycle Ring */}
            <div className="atelier-card rounded-2xl p-4 sm:p-6">
              <CornerFiligree />

              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-gold" />
                    <h2 className="font-display text-2xl font-semibold text-ivory">
                      Pre-Send Audit
                    </h2>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-sage">
                    {validation.isValid
                      ? "Single unbroken gift loop ready to seal."
                      : `${passedCheckCount}/5 roster checks verified.`}
                  </p>
                </div>

                <SecretCycleWreath
                  participantCount={validation.participantCount}
                  isValid={validation.isValid}
                  dispatching={dispatching}
                  completedOk={Boolean(dispatchResult?.ok)}
                />
              </div>

              <ul className="space-y-2 text-xs">
                <AuditCheckRow
                  ok={validation.checks.minimumCountMet}
                  label="At least 3 guests (prevents mutual 2-way reveals)"
                />
                <AuditCheckRow
                  ok={validation.checks.allNamesPresent}
                  label="Every participant has a valid name"
                />
                <AuditCheckRow
                  ok={validation.checks.allEmailsValid}
                  label="Every participant has a valid email address"
                />
                <AuditCheckRow
                  ok={
                    validation.checks.allEmailsUnique && validation.participantCount > 0
                  }
                  label="Zero duplicate emails (nobody tagged twice)"
                />
                <AuditCheckRow
                  ok={validation.checks.allNamesUnique && validation.participantCount > 0}
                  label="Zero duplicate names (unambiguous gift tags)"
                />
                <AuditCheckRow
                  ok={true}
                  label="Zero-storage mode active (ephemeral RAM only)"
                />
              </ul>

              {validation.globalErrors.length > 0 && (
                <div className="mt-3.5 rounded-xl border border-crimson-bright/45 bg-crimson/15 px-3.5 py-2.5 text-xs text-[#ffb0b7]">
                  {validation.globalErrors[0]}
                </div>
              )}
            </div>

            {/* 2. Gmail SMTP Courier Card */}
            <div className="atelier-card rounded-2xl p-4 sm:p-6">
              <CornerFiligree />

              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ivory">
                    Gmail SMTP Courier
                  </h2>
                  <p className="text-xs text-sage">
                    Sent directly from your Gmail via{" "}
                    <code className="font-mono text-parchment">smtp.gmail.com:465</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAppPasswordHelp((v) => !v)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-gold/25 px-3 py-1.5 text-xs text-gold transition hover:border-gold"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>App Password?</span>
                </button>
              </div>

              {envSmtp.checked && envSmtp.configured && !hasFormCreds && (
                <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-glow/40 bg-emerald-glow/10 px-3 py-2.5 text-xs text-ivory">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-glow" />
                  <span>
                    Server <code className="font-mono">.env</code> configured (
                    <span className="font-mono text-gold-bright">
                      {envSmtp.maskedEmail}
                    </span>
                    ). Enter below only to override.
                  </span>
                </div>
              )}

              {showAppPasswordHelp && (
                <div className="animate-card-enter mb-3.5 space-y-1.5 rounded-xl border border-gold/25 bg-pine-input/90 p-3.5 text-xs leading-relaxed text-parchment">
                  <p className="font-semibold text-gold-bright">
                    How to create a Google App Password:
                  </p>
                  <ol className="list-inside list-decimal space-y-1 text-parchment/90">
                    <li>
                      Enable <strong>2-Step Verification</strong> on your Google Account.
                    </li>
                    <li>
                      Visit <strong>myaccount.google.com/apppasswords</strong> and
                      generate a new 16-character App Password (e.g. &ldquo;Secret
                      Santa&rdquo;).
                    </li>
                    <li>
                      Paste the 16 characters below or add them to your{" "}
                      <code className="font-mono">.env</code> file.
                    </li>
                  </ol>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="gmail-user"
                    className="mb-1 block text-xs font-medium text-parchment"
                  >
                    Your Gmail Address
                  </label>
                  <input
                    id="gmail-user"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    value={gmailUser}
                    onChange={(e) => {
                      setGmailUser(e.target.value);
                      setSmtpVerifiedState({ status: "idle" });
                    }}
                    placeholder={
                      envSmtp.configured
                        ? `Using ${envSmtp.maskedEmail} (or enter to override)`
                        : "you@gmail.com"
                    }
                    className="min-h-[44px] w-full rounded-lg border border-gold/25 bg-pine-input px-3 py-2 font-mono text-base text-ivory placeholder:text-sage/55 focus:border-gold focus:outline-none sm:text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="gmail-app-password"
                    className="mb-1 block text-xs font-medium text-parchment"
                  >
                    Google App Password (16 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="gmail-app-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={gmailAppPassword}
                      onChange={(e) => {
                        setGmailAppPassword(e.target.value);
                        setSmtpVerifiedState({ status: "idle" });
                      }}
                      placeholder="abcd efgh ijkl mnop"
                      className="min-h-[44px] w-full rounded-lg border border-gold/25 bg-pine-input py-2 pl-3 pr-12 font-mono text-base text-ivory placeholder:text-sage/55 focus:border-gold focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide App Password" : "Show App Password"
                      }
                      className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-sage hover:text-ivory"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!hasAnySmtpCreds || verifyingSmtp}
                    onClick={handleVerifySmtp}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gold/35 bg-pine-elevated px-4 py-2 text-xs font-medium text-gold-bright transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${verifyingSmtp ? "animate-spin" : ""}`}
                    />
                    <span>
                      {verifyingSmtp ? "Verifying SMTP..." : "Verify Gmail SMTP"}
                    </span>
                  </button>

                  {smtpVerifiedState.status === "verified" && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-glow">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                {smtpVerifiedState.status !== "idle" && smtpVerifiedState.message && (
                  <p
                    className={`rounded-lg px-3 py-2.5 text-xs ${
                      smtpVerifiedState.status === "verified"
                        ? "border border-emerald-glow/35 bg-emerald-glow/10 text-emerald-glow"
                        : "border border-crimson-bright/45 bg-crimson/15 text-[#ffb0b7]"
                    }`}
                  >
                    {smtpVerifiedState.message}
                  </p>
                )}
              </div>
            </div>

            {/* 3. Crimson Wax Seal Dispatch Action */}
            <div className="atelier-card rounded-2xl p-4 sm:p-6">
              {!confirmOpen ? (
                <button
                  type="button"
                  disabled={!canDispatch}
                  onClick={() => setConfirmOpen(true)}
                  className="wax-seal-btn group relative flex min-h-[56px] w-full items-center justify-center gap-3 overflow-hidden rounded-2xl px-5 py-3.5 text-sm font-semibold text-ivory disabled:cursor-not-allowed disabled:opacity-45 sm:text-base"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-hover:animate-shimmer"
                  />
                  <WaxSealEmblem spinning={dispatching} />
                  <span>
                    {dispatching
                      ? dispatchStage || "Sealing & Dispatching..."
                      : "Seal Envelopes & Send Secret Mails"}
                  </span>
                  <Send className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              ) : (
                <div className="animate-card-enter space-y-3 rounded-xl border border-gold/45 bg-pine-input/95 p-4">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-gold-bright" />
                    <div>
                      <h3 className="font-display text-xl font-semibold text-ivory">
                        Ready to Draw &amp; Dispatch {validation.participantCount} Secret
                        Emails?
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-parchment">
                        Each guest will immediately receive an email via Gmail with only
                        their assigned recipient. Pairings will never be shown to you or
                        stored anywhere.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(false)}
                      className="min-h-[44px] flex-1 rounded-xl border border-gold/30 px-3 py-2.5 text-xs font-medium text-parchment transition hover:border-gold hover:text-ivory"
                    >
                      Go Back
                    </button>
                    <button
                      type="button"
                      onClick={handleDispatch}
                      className="wax-seal-btn flex min-h-[48px] flex-[1.5] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-ivory"
                    >
                      <WaxSealEmblem />
                      <span>Confirm &amp; Send Now</span>
                    </button>
                  </div>
                </div>
              )}

              {!canDispatch && !dispatching && (
                <p className="mt-2.5 text-center text-[11px] text-sage">
                  {!validation.isValid
                    ? "Resolve all guest validation checks above to unlock dispatch."
                    : "Enter your Gmail address & App Password (or set .env) to unlock dispatch."}
                </p>
              )}
            </div>
          </aside>
        </div>

        {/* Post-Send Integrity Certificate & Blind Dispatch Receipt */}
        {dispatchResult && (
          <section
            ref={certificateRef}
            aria-live="polite"
            className="atelier-card animate-card-enter mt-8 rounded-2xl p-5 sm:p-8"
          >
            <CornerFiligree />

            {dispatchResult.error && !dispatchResult.postSendAudit ? (
              <div className="flex items-start gap-3 text-[#ffb0b7]">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-crimson-bright" />
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ivory">
                    Dispatch Aborted Before Sending
                  </h2>
                  <p className="mt-1 text-sm">{dispatchResult.error}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 border-b border-gold/25 pb-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${
                        dispatchResult.ok
                          ? "border-emerald-glow/60 bg-emerald-glow/15 text-emerald-glow"
                          : "border-crimson-bright/60 bg-crimson/20 text-[#ffb0b7]"
                      }`}
                    >
                      {dispatchResult.ok ? (
                        <CheckCircle2 className="h-6 w-6" />
                      ) : (
                        <AlertTriangle className="h-6 w-6" />
                      )}
                    </div>
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold">
                        Post-Send Integrity Certificate
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-ivory sm:text-3xl">
                        {dispatchResult.ok
                          ? "All Secret Envelopes Sealed & Delivered"
                          : "Dispatch Completed with Delivery Warnings"}
                      </h2>
                      <p className="mt-1 text-xs text-sage">
                        Sent from{" "}
                        <span className="font-mono text-parchment">
                          {dispatchResult.senderMasked}
                        </span>{" "}
                        • Ephemeral pairings purged from server memory
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-xl border border-gold/35 bg-pine-elevated px-4 py-2 text-xs font-medium text-gold-bright transition hover:border-gold"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Start Fresh Exchange</span>
                  </button>
                </div>

                {/* Mathematical Pre & Post Send Audit Grid */}
                {dispatchResult.preSendAudit && dispatchResult.postSendAudit && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-gold/20 bg-pine-input/70 p-4">
                      <h3 className="mb-2.5 font-mono text-xs uppercase tracking-wider text-gold">
                        Pre-Send Draw Verification
                      </h3>
                      <ul className="space-y-1.5 text-xs">
                        <AuditCheckRow
                          ok={dispatchResult.preSendAudit.allParticipantsIncluded}
                          label={`All ${dispatchResult.preSendAudit.totalParticipants} guests included as givers & receivers`}
                        />
                        <AuditCheckRow
                          ok={dispatchResult.preSendAudit.noDuplicateReceivers}
                          label={`${dispatchResult.preSendAudit.uniqueReceiversCount} unique gift recipients (no duplicate tags)`}
                        />
                        <AuditCheckRow
                          ok={dispatchResult.preSendAudit.noSelfAssignments}
                          label="Zero self-assignments verified"
                        />
                        <AuditCheckRow
                          ok={dispatchResult.preSendAudit.noMutualPairs}
                          label="Zero 2-person mutual loops (full cycle)"
                        />
                      </ul>
                    </div>

                    <div className="rounded-xl border border-gold/20 bg-pine-input/70 p-4">
                      <h3 className="mb-2.5 font-mono text-xs uppercase tracking-wider text-gold">
                        Post-Send Delivery Verification
                      </h3>
                      <ul className="space-y-1.5 text-xs">
                        <AuditCheckRow
                          ok={dispatchResult.postSendAudit.everyParticipantEmailedOnce}
                          label={`${dispatchResult.postSendAudit.emailsAccepted}/${dispatchResult.postSendAudit.totalParticipants} Gmail deliveries accepted`}
                        />
                        <AuditCheckRow
                          ok={
                            dispatchResult.postSendAudit
                              .everyParticipantTaggedAsReceiverOnce
                          }
                          label="Every guest assigned to exactly 1 sent email"
                        />
                        <AuditCheckRow
                          ok={dispatchResult.postSendAudit.zeroUnassignedOrDuplicated}
                          label="Zero unassigned or double-tagged guests"
                        />
                        <AuditCheckRow
                          ok={dispatchResult.postSendAudit.zeroStorageConfirmed}
                          label="Zero storage confirmed (pairings discarded)"
                        />
                      </ul>
                    </div>
                  </div>
                )}

                {/* Blind Per-Guest Delivery Receipt (NEVER exposes receiver) */}
                {dispatchResult.statuses && dispatchResult.statuses.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-mono text-xs uppercase tracking-wider text-gold">
                      Blind Delivery Receipts (Recipients Hidden for Secrecy)
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {dispatchResult.statuses.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-xs ${
                            item.sent
                              ? "border-gold/25 bg-pine-input/65"
                              : "border-crimson-bright/60 bg-crimson/15"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ivory">{item.name}</p>
                            <p className="truncate font-mono text-[11px] text-sage">
                              {item.email}
                            </p>
                            {item.error && (
                              <p className="mt-1 text-[11px] text-[#ffb0b7]">
                                {item.error}
                              </p>
                            )}
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase ${
                              item.sent
                                ? "bg-emerald-glow/15 text-emerald-glow"
                                : "bg-crimson/35 text-[#ffb0b7]"
                            }`}
                          >
                            {item.sent ? (
                              <>
                                <Check className="h-3 w-3" />
                                Sealed
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" />
                                Failed
                              </>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Thumb-Zone Mobile Sticky Action Bar (< lg) */}
      <div className="mobile-dock fixed inset-x-0 bottom-0 z-30 px-4 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold">
              {validation.participantCount} Guests • {passedCheckCount}/5 Checks
            </p>
            <p className="truncate text-xs text-parchment">
              {canDispatch
                ? "Ready to seal & send"
                : !validation.isValid
                  ? "Complete guest list"
                  : "Verify Gmail SMTP"}
            </p>
          </div>

          {canDispatch ? (
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(true);
                scrollToDispatchDesk();
              }}
              className="wax-seal-btn flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-ivory"
            >
              <WaxSealEmblem spinning={dispatching} />
              <span>{dispatching ? "Sending..." : "Seal & Send"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={scrollToDispatchDesk}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-gold/40 bg-pine-elevated px-3.5 py-2 text-xs font-medium text-gold-bright"
            >
              <span>Audit &amp; SMTP</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <EmailPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        eventTitle={eventTitle}
        budgetNote={budgetNote}
        personalNote={personalNote}
      />
    </>
  );
}

function AuditCheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-glow" />
      ) : (
        <span className="h-4 w-4 shrink-0 rounded-full border border-gold/40 bg-pine-input" />
      )}
      <span className={ok ? "text-parchment" : "text-sage"}>{label}</span>
    </li>
  );
}
