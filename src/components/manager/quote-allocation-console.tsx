"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CheckCircle2,
  Loader2,
  Phone,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { buildStudentWhatsAppUpdateMessage, buildWhatsAppUrl } from "@/lib/notifications/whatsapp";
import { StatusChip } from "@/components/ui/status-chip";
import type { RoomCategorySlug } from "@/lib/data/tewu-rooms";
import type { BookingStatus, StudentGender } from "@/lib/domain/types";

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

export function QuoteAllocationConsole({
  initialQuotes,
}: {
  initialQuotes: ManagerQuoteItem[];
}) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<ManagerQuoteItem[]>(initialQuotes);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastWaAction, setLastWaAction] = useState<{ studentName: string; url: string } | null>(null);

  // Per-card inputs
  const [quoteAmountGhs, setQuoteAmountGhs] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});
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

  async function handleSendQuote(q: ManagerQuoteItem) {
    setError(null);
    setFeedback(null);
    const defaultGhs = ((q.quotedAmountPesewas ?? q.priceSnapshotPesewas) / 100).toFixed(2);
    const raw = (quoteAmountGhs[q.id] ?? defaultGhs).replace(/,/g, "").trim();
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Enter a valid positive quote amount in GH₵.");
      return;
    }

    setBusyId(q.id);
    try {
      const res = await fetch(`/api/v1/quotes/${q.id}/send-quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quotedAmountGhs: numeric,
          quoteNote: quoteNotes[q.id]?.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not send quote.");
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
          quoteNote: quoteNotes[q.id]?.trim() || undefined,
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
      {/* Filter Pills */}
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
                  <div className="grid gap-3 border-t border-[#F2ECE0] pt-4 md:grid-cols-12 md:items-end">
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-medium text-[#4B5955] mb-1">
                        Quote Amount (GH₵)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={amountGhs}
                        onChange={(e) => setQuoteAmountGhs((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="10000.00"
                        className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm font-semibold tabular-nums"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className="block text-[11px] font-medium text-[#4B5955] mb-1">
                        Bank Details / Note for Student
                      </label>
                      <input
                        type="text"
                        value={quoteNotes[q.id] ?? ""}
                        onChange={(e) => setQuoteNotes((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Bank name, account #, use Quote # as ref"
                        className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-xs"
                      />
                    </div>
                    <div className="md:col-span-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSendQuote(q)}
                        className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        <span>Send Quote</span>
                      </button>
                    </div>
                    <div className="md:col-span-12 flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={rejectReasons[q.id] ?? ""}
                        onChange={(e) => setRejectReasons((p) => ({ ...p, [q.id]: e.target.value }))}
                        placeholder="Optional decline reason…"
                        className="flex-1 min-w-[200px] min-h-[38px] rounded-[8px] border border-[#DFD6C5] bg-white px-3 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReject(q)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Decline</span>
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
