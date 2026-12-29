"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CheckCircle2,
  Landmark,
  Loader2,
  Phone,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { sendQuoteSchema, updateQuoteSettingsSchema } from "@/lib/domain/schemas";
import {
  buildStudentWhatsAppUpdateMessage,
  buildWhatsAppUrl,
  formatHumanizedQuoteMessage,
} from "@/lib/notifications/whatsapp";
import { FieldError } from "@/components/ui/field-error";
import { StatusChip } from "@/components/ui/status-chip";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";
import type { BookingStatus, QuoteBankDetails, StudentGender } from "@/lib/domain/types";

export interface ManagerQuoteItem {
  id: string;
  bookingNo: string;
  quoteNo: string;
  studentId: string;
  studentName: string;
  studentGender: StudentGender;
  studentPhone: string;
  studentEmail: string;
  institutionName: string;
  studentNumber: string;
  categorySlug: RoomCategorySlug;
  categoryName: string;
  floorPreference: string;
  notes?: string;
  status: BookingStatus;
  priceSnapshotPesewas: number;
  quotedAmountPesewas?: number;
  quoteNote?: string;
  paymentReference?: string;
  paymentProofUrl?: string;
  decisionReason?: string;
  submittedAt: string;
  allocation?: {
    allocationId: string;
    roomNumber: string;
    bedNumber: string;
    floor: string;
    status: string;
  } | null;
}

interface FloorMapRoom {
  id: string;
  roomNumber: string;
  floor: string;
  categorySlug: RoomCategorySlug;
  categoryName: string;
  capacity: number;
  roomGender: StudentGender | "open";
  beds: {
    id: string;
    bedNumber: string;
    state: "free" | "held" | "occupied" | "unavailable";
  }[];
}

type FilterKey = "all" | "needs_quote" | "quoted" | "ready_to_allocate" | "allocated" | "rejected";

function statusTone(status: string): "moss" | "teal" | "amber" | "brick" {
  if (status === "allocated" || status === "active" || status === "completed") return "moss";
  if (status === "paid_confirmed" || status === "confirmed") return "teal";
  if (status === "rejected" || status === "cancelled") return "brick";
  return "amber";
}

const FALLBACK_DEFAULT_NOTE =
  "Use your Quote # as payment reference on your bank transfer or branch deposit, then upload your payment proof on the student portal.";

const EMPTY_BANK_DETAILS: QuoteBankDetails = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  branch: "",
  extraNote: "",
};

function isBankDetailsComplete(d: QuoteBankDetails): boolean {
  return (
    d.bankName.trim().length >= 2 &&
    d.accountName.trim().length >= 2 &&
    d.accountNumber.trim().length >= 5 &&
    d.branch.trim().length >= 2
  );
}

export function QuoteAllocationConsole({
  initialQuotes,
  initialDefaultQuoteNote = FALLBACK_DEFAULT_NOTE,
  initialBankDetails = EMPTY_BANK_DETAILS,
  initialAutoSendQuote = false,
}: {
  initialQuotes: ManagerQuoteItem[];
  initialDefaultQuoteNote?: string;
  initialBankDetails?: QuoteBankDetails;
  initialAutoSendQuote?: boolean;
}) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<ManagerQuoteItem[]>(initialQuotes);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastWaAction, setLastWaAction] = useState<{ studentName: string; url: string } | null>(null);

  // Saved Default Bank Details & Auto-Quote Settings
  const [savedDefaultNote, setSavedDefaultNote] = useState<string>(
    initialDefaultQuoteNote.trim() || FALLBACK_DEFAULT_NOTE
  );
  const [savedBankDetails, setSavedBankDetails] = useState<QuoteBankDetails>({
    bankName: initialBankDetails?.bankName ?? "",
    accountName: initialBankDetails?.accountName ?? "",
    accountNumber: initialBankDetails?.accountNumber ?? "",
    branch: initialBankDetails?.branch ?? "",
    extraNote: initialBankDetails?.extraNote ?? "",
  });
  const [autoSendQuote, setAutoSendQuote] = useState<boolean>(Boolean(initialAutoSendQuote));
  const [templateOpen, setTemplateOpen] = useState(false);
  const [bankDraft, setBankDraft] = useState<QuoteBankDetails>({
    bankName: initialBankDetails?.bankName ?? "",
    accountName: initialBankDetails?.accountName ?? "",
    accountNumber: initialBankDetails?.accountNumber ?? "",
    branch: initialBankDetails?.branch ?? "",
    extraNote: initialBankDetails?.extraNote ?? "",
  });
  const [autoDraft, setAutoDraft] = useState<boolean>(Boolean(initialAutoSendQuote));
  const [bankFieldErrors, setBankFieldErrors] = useState<Record<string, string>>({});
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateSaved, setTemplateSaved] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Per-card inputs & validation errors
  const [quoteAmountGhs, setQuoteAmountGhs] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});
  const [quoteNoteErrors, setQuoteNoteErrors] = useState<Record<string, string>>({});
  const [payRefs, setPayRefs] = useState<Record<string, string>>({});
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  // Allocation Modal State
  const [allocQuote, setAllocQuote] = useState<ManagerQuoteItem | null>(null);
  const [rooms, setRooms] = useState<FloorMapRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState<string>("");
  const [showOtherCategories, setShowOtherCategories] = useState(false);

  async function refreshQuotes() {
    const res = await fetch("/api/v1/quotes", { credentials: "same-origin" });
    if (res.ok) {
      const json = await res.json();
      setQuotes(json.data ?? []);
    }
    router.refresh();
  }

  async function handleSaveDefaultTemplate(e: React.FormEvent) {
    e.preventDefault();
    setTemplateError(null);
    setBankFieldErrors({});
    setTemplateSaved(false);
    const parsed = updateQuoteSettingsSchema.safeParse({
      autoSendQuote: autoDraft,
      bankDetails: bankDraft,
    });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrs[key]) nextErrs[key] = issue.message;
      }
      setBankFieldErrors(nextErrs);
      setTemplateError(parsed.error.issues[0]?.message ?? "Check highlighted bank detail fields.");
      return;
    }
    setSavingTemplate(true);
    try {
      const res = await fetch("/api/v1/settings/quote-note", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (json?.errors && typeof json.errors === "object") {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v?.[0]) mapped[k] = v[0];
          }
          setBankFieldErrors(mapped);
        }
        setTemplateError(json?.detail ?? "Could not save bank details and auto-quote setting.");
        return;
      }
      const nextBank = (json?.data?.quoteBankDetails as QuoteBankDetails | undefined) ?? parsed.data.bankDetails;
      const nextNote = (json?.data?.defaultQuoteNote as string | undefined) ?? FALLBACK_DEFAULT_NOTE;
      const nextAuto = Boolean(json?.data?.autoSendQuote);
      setSavedBankDetails(nextBank);
      setBankDraft(nextBank);
      setSavedDefaultNote(nextNote);
      setAutoSendQuote(nextAuto);
      setAutoDraft(nextAuto);
      setTemplateSaved(true);
      router.refresh();
    } catch {
      setTemplateError("Network error while saving bank details.");
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleSendQuote(q: ManagerQuoteItem) {
    setError(null);
    setFeedback(null);
    setQuoteNoteErrors((p) => ({ ...p, [q.id]: "" }));
    const defaultGhs = ((q.quotedAmountPesewas ?? q.priceSnapshotPesewas) / 100).toFixed(2);
    const raw = (quoteAmountGhs[q.id] ?? defaultGhs).replace(/,/g, "").trim();
    const numeric = Number(raw);
    const resolvedNote = (quoteNotes[q.id] ?? savedDefaultNote).trim();

    const parsed = sendQuoteSchema.safeParse({
      quotedAmountGhs: numeric,
      quoteNote: resolvedNote || undefined,
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      if (errs.quoteNote?.[0]) {
        setQuoteNoteErrors((p) => ({ ...p, [q.id]: errs.quoteNote![0]! }));
      }
      setError(errs.quotedAmountGhs?.[0] ?? errs.quoteNote?.[0] ?? "Check quote amount and bank details.");
      return;
    }

    setBusyId(q.id);
    try {
      const res = await fetch(`/api/v1/quotes/${q.id}/send-quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (json?.errors?.quoteNote?.[0]) {
          setQuoteNoteErrors((p) => ({ ...p, [q.id]: json.errors.quoteNote[0] }));
        }
        setError(json?.detail ?? "Could not send quote.");
        return;
      }
      setFeedback(`Quote ${q.quoteNo} sent at GH₵ ${numeric.toLocaleString("en-GH", { minimumFractionDigits: 2 })}.`);
      const waUrl = buildWhatsAppUrl(
        q.studentPhone,
        buildStudentWhatsAppUpdateMessage({
          studentName: q.studentName,
          quoteNo: q.quoteNo,
          categoryName: q.categoryName,
          status: "quoted",
          quotedAmountPesewas: Math.round(numeric * 100),
          quoteNote: resolvedNote || undefined,
        })
      );
      setLastWaAction(waUrl ? { studentName: q.studentName, url: waUrl } : null);
      await refreshQuotes();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkPaid(q: ManagerQuoteItem) {
    setError(null);
    setFeedback(null);
    const ref = payRefs[q.id]?.trim() ?? "";
    if (ref.length < 3) {
      setError("Enter the bank transfer or teller reference (at least 3 characters).");
      return;
    }

    setBusyId(q.id);
    try {
      const res = await fetch(`/api/v1/quotes/${q.id}/mark-paid`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentReference: ref,
          amountGhs: (q.quotedAmountPesewas ?? q.priceSnapshotPesewas) > 0
            ? (q.quotedAmountPesewas ?? q.priceSnapshotPesewas) / 100
            : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not mark quote as paid.");
        return;
      }
      setFeedback(`Payment confirmed for ${q.studentName} (${q.quoteNo}). Ready to allocate a room & bed.`);
      const waUrl = buildWhatsAppUrl(
        q.studentPhone,
        buildStudentWhatsAppUpdateMessage({
          studentName: q.studentName,
          quoteNo: q.quoteNo,
          categoryName: q.categoryName,
          status: "paid_confirmed",
          paymentReference: ref,
        })
      );
      setLastWaAction(waUrl ? { studentName: q.studentName, url: waUrl } : null);
      await refreshQuotes();
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(q: ManagerQuoteItem) {
    setError(null);
    setFeedback(null);
    const reason = rejectReasons[q.id]?.trim() ?? "";
    if (reason.length < 3) {
      setError("Enter a clear reason (at least 3 characters) before declining.");
      return;
    }

    setBusyId(q.id);
    try {
      const res = await fetch(`/api/v1/quotes/${q.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not reject quote request.");
        return;
      }
      setFeedback(`Quote ${q.quoteNo} declined.`);
      const waUrl = buildWhatsAppUrl(
        q.studentPhone,
        buildStudentWhatsAppUpdateMessage({
          studentName: q.studentName,
          quoteNo: q.quoteNo,
          categoryName: q.categoryName,
          status: "rejected",
          reason,
        })
      );
      setLastWaAction(waUrl ? { studentName: q.studentName, url: waUrl } : null);
      await refreshQuotes();
    } finally {
      setBusyId(null);
    }
  }

  async function openAllocateModal(q: ManagerQuoteItem) {
    setError(null);
    setFeedback(null);
    setAllocQuote(q);
    setSelectedBedId("");
    setShowOtherCategories(false);
    setLoadingRooms(true);
    try {
      const res = await fetch("/api/v1/floor-map", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Failed to load floor map.");
      const json = await res.json();
      setRooms(json.data.rooms ?? []);
    } catch {
      setError("Could not load available rooms. Try again.");
    } finally {
      setLoadingRooms(false);
    }
  }

  async function confirmAllocation() {
    if (!allocQuote || !selectedBedId) return;
    setError(null);
    setBusyId(allocQuote.id);
    try {
      const res = await fetch("/api/v1/allocations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: allocQuote.id,
          bedId: selectedBedId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Room allocation failed.");
        return;
      }
      setFeedback(
        `Allocated Room ${json.data.roomNumber} · ${json.data.bedNumber} to ${allocQuote.studentName}.`
      );
      const waUrl = buildWhatsAppUrl(
        allocQuote.studentPhone,
        buildStudentWhatsAppUpdateMessage({
          studentName: allocQuote.studentName,
          quoteNo: allocQuote.quoteNo,
          categoryName: allocQuote.categoryName,
          status: "allocated",
          roomNumber: json.data.roomNumber,
          bedNumber: json.data.bedNumber,
        })
      );
      setLastWaAction(waUrl ? { studentName: allocQuote.studentName, url: waUrl } : null);
      setAllocQuote(null);
      await refreshQuotes();
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    return {
      all: quotes.length,
      needs_quote: quotes.filter((q) => ["quote_requested", "submitted", "needs_info"].includes(q.status)).length,
      quoted: quotes.filter((q) => ["quoted", "approved"].includes(q.status)).length,
      ready_to_allocate: quotes.filter((q) => q.status === "paid_confirmed" && !q.allocation).length,
      allocated: quotes.filter((q) => Boolean(q.allocation) || ["allocated", "active", "completed"].includes(q.status)).length,
      rejected: quotes.filter((q) => ["rejected", "cancelled"].includes(q.status)).length,
    };
  }, [quotes]);

  const filtered = useMemo(() => {
    switch (filter) {
      case "needs_quote":
        return quotes.filter((q) => ["quote_requested", "submitted", "needs_info"].includes(q.status));
      case "quoted":
        return quotes.filter((q) => ["quoted", "approved"].includes(q.status));
      case "ready_to_allocate":
        return quotes.filter((q) => q.status === "paid_confirmed" && !q.allocation);
      case "allocated":
        return quotes.filter((q) => Boolean(q.allocation) || ["allocated", "active", "completed"].includes(q.status));
      case "rejected":
        return quotes.filter((q) => ["rejected", "cancelled"].includes(q.status));
      default:
        return quotes;
    }
  }, [quotes, filter]);

  const modalRooms = useMemo(() => {
    if (!allocQuote) return [];
    const base = showOtherCategories
      ? rooms
      : rooms.filter((r) => r.categorySlug === allocQuote.categorySlug);
    return base.filter((r) => r.beds.some((b) => b.state === "free"));
  }, [rooms, allocQuote, showOtherCategories]);

  return (
    <div className="space-y-4">
      {/* Filter Pills & Default Bank Details Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `All (${counts.all})`],
              ["needs_quote", `Needs Quote (${counts.needs_quote})`],
              ["quoted", `Awaiting Bank (${counts.quoted})`],
              ["ready_to_allocate", `Ready to Allocate (${counts.ready_to_allocate})`],
              ["allocated", `Allocated (${counts.allocated})`],
              ["rejected", `Declined (${counts.rejected})`],
            ] as [FilterKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors ${
                filter === key
                  ? "bg-[#0E4A46] text-white"
                  : "border border-[#DFD6C5] bg-white text-[#4B5955] hover:border-[#0E4A46]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setTemplateOpen((v) => !v);
            setBankDraft(savedBankDetails);
            setAutoDraft(autoSendQuote);
            setBankFieldErrors({});
            setTemplateError(null);
            setTemplateSaved(false);
          }}
          aria-expanded={templateOpen}
          className="min-h-[38px] inline-flex items-center gap-2 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46] transition-colors"
        >
          <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{templateOpen ? "Hide bank & auto-quote" : "Bank details & auto-quote"}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              autoSendQuote ? "bg-[#E6F3EB] text-[#1E5936]" : "bg-[#F2ECE0] text-[#4B5955]"
            }`}
          >
            {autoSendQuote ? "Auto ON" : "Manual"}
          </span>
        </button>
      </div>

      {/* Structured Default Bank Payment Details & Auto-Quote Settings */}
      {templateOpen && (
        <form
          onSubmit={handleSaveDefaultTemplate}
          noValidate
          className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
        >
          <div>
            <h3 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
              <Landmark className="h-4 w-4" aria-hidden="true" />
              <span>Bank Payment Details &amp; Auto-Quote Settings</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#4B5955]">
              Save your official bank account once. Quotes automatically include these fields in a clear, polite message. Payment confirmation and room allocation always remain manual.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bank-name" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Bank Name
              </label>
              <input
                id="bank-name"
                type="text"
                maxLength={100}
                aria-invalid={Boolean(bankFieldErrors["bankDetails.bankName"])}
                aria-describedby={bankFieldErrors["bankDetails.bankName"] ? "bank-name-err" : undefined}
                value={bankDraft.bankName}
                onChange={(e) => {
                  setBankDraft((p) => ({ ...p, bankName: e.target.value }));
                  setTemplateSaved(false);
                  if (bankFieldErrors["bankDetails.bankName"]) {
                    setBankFieldErrors((p) => ({ ...p, "bankDetails.bankName": "" }));
                  }
                }}
                placeholder="e.g. Fidelity Bank Ghana"
                className={`w-full min-h-[42px] rounded-[10px] border bg-[#FAF6EF] px-3.5 text-sm outline-none focus:border-[#0E4A46] ${
                  bankFieldErrors["bankDetails.bankName"] ? "border-[#A32D2D]" : "border-[#DFD6C5]"
                }`}
              />
              <FieldError id="bank-name-err" message={bankFieldErrors["bankDetails.bankName"]} />
            </div>

            <div>
              <label htmlFor="bank-branch" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Branch
              </label>
              <input
                id="bank-branch"
                type="text"
                maxLength={80}
                aria-invalid={Boolean(bankFieldErrors["bankDetails.branch"])}
                aria-describedby={bankFieldErrors["bankDetails.branch"] ? "bank-branch-err" : undefined}
                value={bankDraft.branch}
                onChange={(e) => {
                  setBankDraft((p) => ({ ...p, branch: e.target.value }));
                  setTemplateSaved(false);
                  if (bankFieldErrors["bankDetails.branch"]) {
                    setBankFieldErrors((p) => ({ ...p, "bankDetails.branch": "" }));
                  }
                }}
                placeholder="e.g. Ridge"
                className={`w-full min-h-[42px] rounded-[10px] border bg-[#FAF6EF] px-3.5 text-sm outline-none focus:border-[#0E4A46] ${
                  bankFieldErrors["bankDetails.branch"] ? "border-[#A32D2D]" : "border-[#DFD6C5]"
                }`}
              />
              <FieldError id="bank-branch-err" message={bankFieldErrors["bankDetails.branch"]} />
            </div>

            <div>
              <label htmlFor="account-name" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Account Name
              </label>
              <input
                id="account-name"
                type="text"
                maxLength={120}
                aria-invalid={Boolean(bankFieldErrors["bankDetails.accountName"])}
                aria-describedby={bankFieldErrors["bankDetails.accountName"] ? "account-name-err" : undefined}
                value={bankDraft.accountName}
                onChange={(e) => {
                  setBankDraft((p) => ({ ...p, accountName: e.target.value }));
                  setTemplateSaved(false);
                  if (bankFieldErrors["bankDetails.accountName"]) {
                    setBankFieldErrors((p) => ({ ...p, "bankDetails.accountName": "" }));
                  }
                }}
                placeholder="e.g. TEWU Premium Hostel Limited"
                className={`w-full min-h-[42px] rounded-[10px] border bg-[#FAF6EF] px-3.5 text-sm outline-none focus:border-[#0E4A46] ${
                  bankFieldErrors["bankDetails.accountName"] ? "border-[#A32D2D]" : "border-[#DFD6C5]"
                }`}
              />
              <FieldError id="account-name-err" message={bankFieldErrors["bankDetails.accountName"]} />
            </div>

            <div>
              <label htmlFor="account-number" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Account Number
              </label>
              <input
                id="account-number"
                type="text"
                inputMode="numeric"
                maxLength={40}
                aria-invalid={Boolean(bankFieldErrors["bankDetails.accountNumber"])}
                aria-describedby={bankFieldErrors["bankDetails.accountNumber"] ? "account-number-err" : undefined}
                value={bankDraft.accountNumber}
                onChange={(e) => {
                  setBankDraft((p) => ({ ...p, accountNumber: e.target.value }));
                  setTemplateSaved(false);
                  if (bankFieldErrors["bankDetails.accountNumber"]) {
                    setBankFieldErrors((p) => ({ ...p, "bankDetails.accountNumber": "" }));
                  }
                }}
                placeholder="e.g. 1070035471818"
                className={`w-full min-h-[42px] rounded-[10px] border bg-[#FAF6EF] px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[#0E4A46] ${
                  bankFieldErrors["bankDetails.accountNumber"] ? "border-[#A32D2D]" : "border-[#DFD6C5]"
                }`}
              />
              <FieldError id="account-number-err" message={bankFieldErrors["bankDetails.accountNumber"]} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="bank-extra" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Extra note for students (optional)
              </label>
              <textarea
                id="bank-extra"
                rows={2}
                maxLength={240}
                value={bankDraft.extraNote ?? ""}
                onChange={(e) => {
                  setBankDraft((p) => ({ ...p, extraNote: e.target.value }));
                  setTemplateSaved(false);
                }}
                placeholder="e.g. Keep your bank deposit slip safe and bring it along on check-in day."
                className="w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 py-2 text-sm outline-none focus:border-[#0E4A46]"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoDraft}
              onChange={(e) => {
                setAutoDraft(e.target.checked);
                setTemplateSaved(false);
                setTemplateError(null);
              }}
              className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-semibold text-[#1B2321]">
                Automatically send official quote when a student submits a request
              </span>
              <span className="text-[#4B5955]">
                Students immediately see the semester fee and the bank details above on their portal and push alert. Payment verification (Mark Paid) and room/bed allocation stay 100% manual.
              </span>
            </span>
          </label>

          {isBankDetailsComplete(bankDraft) && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[#4B5955]">
                Preview of the message students will receive:
              </p>
              <pre className="whitespace-pre-wrap rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5 font-sans text-xs leading-relaxed text-[#1B2321]">
                {formatHumanizedQuoteMessage(bankDraft, "QT-2026-000123")}
              </pre>
            </div>
          )}

          {templateError && (
            <p role="alert" className="text-xs font-semibold text-[#A32D2D]">
              {templateError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingTemplate}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
            >
              {savingTemplate ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Save className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>Save bank details &amp; quote settings</span>
            </button>
            {templateSaved && (
              <span role="status" className="text-xs font-semibold text-[#1E5936] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved. Auto-quote is {autoSendQuote ? "ON" : "OFF"}.</span>
              </span>
            )}
          </div>
        </form>
      )}

      {feedback && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-3 text-xs font-medium text-[#1E5936]"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </span>
          {lastWaAction && (
            <a
              href={lastWaAction.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-white hover:bg-[#1DA851] transition-colors"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send WhatsApp update to {lastWaAction.studentName.split(" ")[0]}</span>
            </a>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
        >
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-1.5">
          <p className="font-heading text-base font-bold text-[#1B2321]">No requests in this queue</p>
          <p className="text-xs text-[#4B5955]">
            When students submit a room quote request, it appears here immediately for pricing, payment confirmation, and room allocation.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const busy = busyId === q.id;
            const amountGhs =
              quoteAmountGhs[q.id] ??
              ((q.quotedAmountPesewas ?? q.priceSnapshotPesewas) > 0
                ? ((q.quotedAmountPesewas ?? q.priceSnapshotPesewas) / 100).toFixed(2)
                : "");

            return (
              <article
                key={q.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-[#1B2321]">
                        {q.studentName}
                      </h3>
                      <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#0E4A46]">
                        {q.studentGender}
                      </span>
                      <span className="font-mono text-xs text-[#4B5955]">{q.quoteNo}</span>
                    </div>
                    <p className="text-xs text-[#4B5955]">
                      {q.categoryName} · Floor pref: <strong>{q.floorPreference}</strong> · {q.institutionName}
                    </p>
                    <p className="text-[11px] text-[#4B5955] flex flex-wrap items-center gap-3">
                      <a href={`tel:${q.studentPhone}`} className="inline-flex items-center gap-1 font-semibold text-[#0E4A46] hover:underline">
                        <Phone className="h-3 w-3" />
                        {q.studentPhone || q.studentEmail}
                      </a>
                      <span>Submitted {formatAccraDateTime(q.submittedAt)}</span>
                    </p>
                    {q.notes && (
                      <p className="text-xs text-[#1B2321] bg-[#FAF6EF] rounded-[8px] px-3 py-1.5 mt-1">
                        “{q.notes}”
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <StatusChip
                      label={q.status.replace(/_/g, " ")}
                      tone={statusTone(q.status)}
                      icon={q.allocation ? "check" : q.status === "rejected" ? "x" : "clock"}
                    />
                    <span className="font-heading text-sm font-bold text-[#0E4A46] tabular-nums">
                      {(q.quotedAmountPesewas ?? q.priceSnapshotPesewas) > 0
                        ? formatGhs(q.quotedAmountPesewas ?? q.priceSnapshotPesewas)
                        : "Unpriced"}
                    </span>
                  </div>
                </div>

                {/* Action Zone by Stage */}
                {["quote_requested", "submitted", "needs_info"].includes(q.status) && (
                  <div className="space-y-3 border-t border-[#F2ECE0] pt-4">
                    <div className="grid gap-3 md:grid-cols-12 md:items-start">
                      <div className="md:col-span-4">
                        <label htmlFor={`quote-amt-${q.id}`} className="block text-xs font-semibold text-[#1B2321] mb-1.5">
                          Official Quote Amount (GH₵)
                        </label>
                        <input
                          id={`quote-amt-${q.id}`}
                          type="number"
                          step="0.01"
                          min="1"
                          value={amountGhs}
                          onChange={(e) => setQuoteAmountGhs((p) => ({ ...p, [q.id]: e.target.value }))}
                          placeholder="10000.00"
                          className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm font-semibold tabular-nums outline-none focus:border-[#0E4A46]"
                        />
                        <p className="mt-1.5 text-[11px] text-[#4B5955]">
                          Shown on the student portal and WhatsApp quote update.
                        </p>
                      </div>

                      <div className="md:col-span-8">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label htmlFor={`quote-note-${q.id}`} className="block text-xs font-semibold text-[#1B2321]">
                            Bank Details &amp; Payment Instructions
                          </label>
                          <div className="flex items-center gap-3 text-[11px]">
                            {quoteNotes[q.id] !== undefined && quoteNotes[q.id] !== savedDefaultNote && (
                              <button
                                type="button"
                                onClick={() => {
                                  setQuoteNotes((p) => {
                                    const next = { ...p };
                                    delete next[q.id];
                                    return next;
                                  });
                                  setQuoteNoteErrors((p) => ({ ...p, [q.id]: "" }));
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-[#0E4A46] hover:underline"
                              >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                <span>Reset to default</span>
                              </button>
                            )}
                            <span className="text-[#4B5955] tabular-nums">
                              {(quoteNotes[q.id] ?? savedDefaultNote).length}/600
                            </span>
                          </div>
                        </div>
                        <textarea
                          id={`quote-note-${q.id}`}
                          rows={4}
                          maxLength={600}
                          aria-invalid={Boolean(quoteNoteErrors[q.id])}
                          aria-describedby={quoteNoteErrors[q.id] ? `quote-note-err-${q.id}` : undefined}
                          value={quoteNotes[q.id] ?? savedDefaultNote}
                          onChange={(e) => {
                            setQuoteNotes((p) => ({ ...p, [q.id]: e.target.value }));
                            if (quoteNoteErrors[q.id]) setQuoteNoteErrors((p) => ({ ...p, [q.id]: "" }));
                          }}
                          placeholder="Bank name, account name, account number, branch, and reference instructions"
                          className={`w-full rounded-[10px] border bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed text-[#1B2321] outline-none focus:border-[#0E4A46] ${
                            quoteNoteErrors[q.id] ? "border-[#A32D2D]" : "border-[#DFD6C5]"
                          }`}
                        />
                        <FieldError id={`quote-note-err-${q.id}`} message={quoteNoteErrors[q.id]} />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[240px]">
                        <input
                          type="text"
                          value={rejectReasons[q.id] ?? ""}
                          onChange={(e) => setRejectReasons((p) => ({ ...p, [q.id]: e.target.value }))}
                          placeholder="Decline reason (required only if declining)…"
                          className="flex-1 min-w-[180px] min-h-[40px] rounded-[10px] border border-[#DFD6C5] bg-white px-3 text-xs outline-none focus:border-[#0E4A46]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleReject(q)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSendQuote(q)}
                        className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-6 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>Send Quote</span>
                      </button>
                    </div>
                  </div>
                )}

                {["quoted", "approved"].includes(q.status) && (
                  <div className="grid gap-3 border-t border-[#F2ECE0] pt-4 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] font-medium text-[#4B5955] mb-1">
                        Bank Transfer / Branch Teller Reference
                      </label>
                      <input
                        type="text"
                        value={payRefs[q.id] ?? ""}
                        onChange={(e) => setPayRefs((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="e.g. GCB-9948210"
                        className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleMarkPaid(q)}
                        className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#B34E28] px-4 text-xs font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        <span>Mark Paid</span>
                      </button>
                    </div>
                    {q.quoteNote && (
                      <p className="sm:col-span-12 text-[11px] text-[#4B5955]">
                        Sent note: {q.quoteNote}
                      </p>
                    )}
                    {(() => {
                      const waUrl = buildWhatsAppUrl(
                        q.studentPhone,
                        buildStudentWhatsAppUpdateMessage({
                          studentName: q.studentName,
                          quoteNo: q.quoteNo,
                          categoryName: q.categoryName,
                          status: "quoted",
                          quotedAmountPesewas: q.quotedAmountPesewas ?? q.priceSnapshotPesewas,
                          quoteNote: q.quoteNote,
                        })
                      );
                      return waUrl ? (
                        <div className="sm:col-span-12">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-[11px] font-semibold text-white hover:bg-[#1DA851]"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <span>WhatsApp quote to student</span>
                          </a>
                        </div>
                      ) : null;
                    })()}
                    {q.paymentProofUrl && (
                      <div className="sm:col-span-12 rounded-[10px] border border-[#D8E7E3] bg-[#F7FBFA] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0E4A46]">Proof of payment</p>
                        <div className="mt-2 flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={q.paymentProofUrl} alt={`Payment proof for ${q.quoteNo}`} className="h-20 w-20 rounded-[8px] border border-[#DFD6C5] object-cover bg-white" />
                          <a href={q.paymentProofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#0E4A46] underline underline-offset-4">View full proof</a>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {q.status === "paid_confirmed" && !q.allocation && (
                  <div className="border-t border-[#F2ECE0] pt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[#2F7D4F] font-medium">
                        Bank payment confirmed (Ref: <strong>{q.paymentReference}</strong>). Assign a gender-matched room &amp; bed.
                      </p>
                    {q.paymentProofUrl && (
                      <a href={q.paymentProofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#0E4A46] underline underline-offset-4">View payment proof</a>
                    )}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void openAllocateModal(q)}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                    >
                      <BedDouble className="h-4 w-4" />
                      <span>Allocate Room &amp; Bed</span>
                    </button>
                    {(() => {
                      const waUrl = buildWhatsAppUrl(
                        q.studentPhone,
                        buildStudentWhatsAppUpdateMessage({
                          studentName: q.studentName,
                          quoteNo: q.quoteNo,
                          categoryName: q.categoryName,
                          status: "paid_confirmed",
                          paymentReference: q.paymentReference,
                        })
                      );
                      return waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-white hover:bg-[#1DA851]"
                        >
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp update</span>
                        </a>
                      ) : null;
                    })()}
                  </div>
                )}

                {q.allocation && (
                  <div className="border-t border-[#F2ECE0] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0E4A46]">
                      <BedDouble className="h-4 w-4 text-[#2F7D4F]" />
                      Room {q.allocation.roomNumber} · {q.allocation.bedNumber} ({q.allocation.floor})
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {q.paymentReference && <span className="text-[#4B5955]">Ref: {q.paymentReference}</span>}
                      {(() => {
                        const waUrl = buildWhatsAppUrl(
                          q.studentPhone,
                          buildStudentWhatsAppUpdateMessage({
                            studentName: q.studentName,
                            quoteNo: q.quoteNo,
                            categoryName: q.categoryName,
                            status: "allocated",
                            roomNumber: q.allocation.roomNumber,
                            bedNumber: q.allocation.bedNumber,
                            floor: q.allocation.floor,
                          })
                        );
                        return waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#25D366] px-3 text-[11px] font-semibold text-white hover:bg-[#1DA851]"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <span>WhatsApp student</span>
                          </a>
                        ) : null;
                      })()}
                      <button
                        type="button"
                        onClick={async () => {
                          const reason = window.prompt("Reason for ending this allocation?", "Ended by management");
                          if (!reason) return;
                          setError(null);
                          try {
                            const res = await fetch(`/api/v1/allocations/${q.allocation!.allocationId}/end`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ reason }),
                            });
                            const json = await res.json();
                            if (!res.ok) {
                              setError(json.detail ?? "Could not end allocation.");
                              return;
                            }
                            setFeedback(`Allocation ended for ${q.studentName}.`);
                            await refreshQuotes();
                          } catch {
                            setError("Network error while ending allocation.");
                          }
                        }}
                        className="min-h-[36px] rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-3 text-[11px] font-semibold text-[#8B2323] hover:bg-[#A32D2D] hover:text-white"
                      >
                        End allocation
                      </button>
                    </div>
                  </div>
                )}

                {q.status === "rejected" && q.decisionReason && (
                  <div className="border-t border-[#F2ECE0] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p className="text-[#8B2323]">Declined: {q.decisionReason}</p>
                    {(() => {
                      const waUrl = buildWhatsAppUrl(
                        q.studentPhone,
                        buildStudentWhatsAppUpdateMessage({
                          studentName: q.studentName,
                          quoteNo: q.quoteNo,
                          categoryName: q.categoryName,
                          status: "rejected",
                          reason: q.decisionReason,
                        })
                      );
                      return waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#25D366] px-3 text-[11px] font-semibold text-white hover:bg-[#1DA851]"
                        >
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          <span>WhatsApp student</span>
                        </a>
                      ) : null;
                    })()}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Room & Bed Allocation Modal with Live Same-Gender Lock */}
      {allocQuote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Allocate room and bed"
          onClick={() => setAllocQuote(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-[18px] bg-[#FAF6EF] p-6 space-y-5 shadow-2xl border border-[#DFD6C5]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
                  Allocate Room &amp; Bed
                </p>
                <h2 className="font-heading text-xl font-bold text-[#0E4A46]">
                  {allocQuote.studentName} ({allocQuote.studentGender})
                </h2>
                <p className="text-xs text-[#4B5955]">
                  Requested: {allocQuote.categoryName} · Floor pref: {allocQuote.floorPreference}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close allocation modal"
                onClick={() => setAllocQuote(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD6C5] bg-white text-[#1B2321]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#4B5955] cursor-pointer">
              <input
                type="checkbox"
                checked={showOtherCategories}
                onChange={(e) => setShowOtherCategories(e.target.checked)}
                className="h-4 w-4 accent-[#0E4A46]"
              />
              <span>Show all room categories (not just requested)</span>
            </label>

            {loadingRooms ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#4B5955]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading live room availability…</span>
              </div>
            ) : modalRooms.length === 0 ? (
              <p className="rounded-[12px] bg-white border border-[#DFD6C5] p-6 text-center text-xs text-[#4B5955]">
                No open beds found in this category. Try showing all room categories above.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {modalRooms.map((room) => {
                  const genderBlocked =
                    room.roomGender !== "open" && room.roomGender !== allocQuote.studentGender;
                  const freeBeds = room.beds.filter((b) => b.state === "free");

                  return (
                    <div
                      key={room.id}
                      className={`rounded-[12px] border p-3.5 space-y-2.5 ${
                        genderBlocked
                          ? "border-[#E8BDBD] bg-[#FBEAEA]/50 opacity-75"
                          : "border-[#DFD6C5] bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-heading text-sm font-bold text-[#1B2321]">
                            Room {room.roomNumber}
                          </p>
                          <p className="text-[11px] text-[#4B5955]">
                            {room.floor} · {room.categoryName}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            genderBlocked
                              ? "bg-[#FBEAEA] text-[#8B2323]"
                              : room.roomGender === "open"
                                ? "bg-[#E6F3EB] text-[#1E5936]"
                                : "bg-[#E6F0EF] text-[#0E4A46]"
                          }`}
                        >
                          {room.roomGender === "open" ? "Open" : `${room.roomGender} room`}
                        </span>
                      </div>

                      {genderBlocked ? (
                        <p className="text-[11px] text-[#8B2323] flex items-center gap-1">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>Locked to {room.roomGender} residents</span>
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {freeBeds.map((bed) => {
                            const selected = selectedBedId === bed.id;
                            return (
                              <button
                                key={bed.id}
                                type="button"
                                onClick={() => setSelectedBedId(bed.id)}
                                className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                                  selected
                                    ? "bg-[#0E4A46] text-white"
                                    : "border border-[#DFD6C5] bg-[#FAF6EF] text-[#1B2321] hover:border-[#0E4A46]"
                                }`}
                              >
                                {bed.bedNumber}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-[#DFD6C5] pt-4">
              <button
                type="button"
                onClick={() => setAllocQuote(null)}
                className="min-h-[42px] rounded-full border border-[#DFD6C5] bg-white px-5 text-xs font-semibold text-[#1B2321]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedBedId || busyId === allocQuote.id}
                onClick={() => void confirmAllocation()}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
              >
                {busyId === allocQuote.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Room Assignment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
