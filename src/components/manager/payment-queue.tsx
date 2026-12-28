"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, Loader2, QrCode, XCircle } from "lucide-react";
import Link from "next/link";
import { formatAccraDateTime, formatGhs, hoursSince } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";

interface QueuePayment {
  id: string;
  invoiceNo: string;
  studentName: string;
  institutionName: string;
  amountPesewas: number;
  invoiceBalancePesewas: number;
  method: string;
  channel: string;
  gatewayStatus: string;
  gatewayReference?: string;
  proofReference?: string;
  decision: string;
  recordedBy: string;
  decisionNote?: string;
  createdAt: string;
  receipt?: { receiptNo: string; publicCode: string } | null;
}

export function PaymentQueue({ currentUserId }: { currentUserId: string }) {
  const [payments, setPayments] = useState<QueuePayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/v1/payments");
    if (res.ok) {
      const json = await res.json();
      const sorted = (json.data as QueuePayment[]).sort((a, b) => {
        if (a.decision === "pending" && b.decision !== "pending") return -1;
        if (a.decision !== "pending" && b.decision === "pending") return 1;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
      setPayments(sorted);
      if (!selectedId && sorted[0]) setSelectedId(sorted[0].id);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(
    () => payments.find((p) => p.id === selectedId) ?? payments[0] ?? null,
    [payments, selectedId]
  );

  // J / K keyboard navigation for speed
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!payments.length) return;
      const idx = payments.findIndex((p) => p.id === selected?.id);
      if (e.key.toLowerCase() === "j" && idx < payments.length - 1) {
        setSelectedId(payments[idx + 1]!.id);
      } else if (e.key.toLowerCase() === "k" && idx > 0) {
        setSelectedId(payments[idx - 1]!.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [payments, selected]);

  async function decide(decision: "approved" | "rejected") {
    if (!selected) return;
    setBusy(true);
    setBanner(null);
    const res = await fetch(`/api/v1/payments/${selected.id}/decide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note: note || undefined }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBanner({ type: "err", text: json.detail ?? "Decision could not be saved." });
    } else {
      setBanner({
        type: "ok",
        text:
          decision === "approved"
            ? `Payment approved. Receipt ${json.data.receipt?.receiptNo ?? ""} issued.`
            : "Payment rejected and logged.",
      });
      setNote("");
      await load();
    }
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            Payment Approval Queue
          </h1>
          <p className="text-sm text-[#4B5955]">
            Sorted oldest-first. Use <kbd className="rounded border border-[#DFD6C5] bg-white px-1.5 py-0.5 text-xs">J</kbd> /{" "}
            <kbd className="rounded border border-[#DFD6C5] bg-white px-1.5 py-0.5 text-xs">K</kbd> to step through payments. Decisions are permanent and audit-logged.
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`rounded-[8px] border px-4 py-2.5 text-sm ${
            banner.type === "ok"
              ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
              : "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-2">
          {loading ? (
            <div className="h-48 animate-pulse rounded-[10px] bg-[#F2ECE0]" />
          ) : payments.length === 0 ? (
            <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 text-sm text-[#4B5955]">
              No payments waiting. New payments appear here.
            </div>
          ) : (
            payments.map((p) => {
              const ageHours = hoursSince(p.createdAt);
              const isSelected = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    if (typeof window !== "undefined" && window.innerWidth < 1024) {
                      document
                        .getElementById("payment-detail-panel")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className={`w-full rounded-[14px] border p-4 text-left transition-colors ${
                    isSelected
                      ? "border-[#0E4A46] bg-[#E4F0EF]/40 ring-1 ring-[#0E4A46]"
                      : "border-[#DFD6C5] bg-white hover:border-[#0E4A46]/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-sm font-bold text-[#1B2321]">
                        {p.studentName}
                      </p>
                      <p className="text-xs text-[#4B5955]">
                        {p.invoiceNo} · {p.method.toUpperCase()} ({p.channel})
                      </p>
                    </div>
                    <p className="font-heading text-base font-bold text-[#0E4A46] tabular-nums">
                      {formatGhs(p.amountPesewas)}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    {p.decision === "pending" ? (
                      <StatusChip
                        label={ageHours >= 72 ? `${ageHours}h overdue` : ageHours >= 24 ? `${ageHours}h waiting` : `${ageHours}h ago`}
                        tone={ageHours >= 72 ? "brick" : ageHours >= 24 ? "amber" : "neutral"}
                        icon="clock"
                      />
                    ) : (
                      <StatusChip
                        label={p.decision}
                        tone={p.decision === "approved" ? "moss" : "brick"}
                        icon={p.decision === "approved" ? "check" : "x"}
                      />
                    )}
                    <span className="text-[11px] text-[#4B5955]">
                      {p.gatewayReference ?? p.proofReference ?? "Offline"}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <div id="payment-detail-panel" className="lg:col-span-7 scroll-mt-24">
          {selected ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-4 sm:p-6 space-y-5 lg:sticky lg:top-20">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#F2ECE0] pb-4">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-[#4B5955] truncate">
                    {selected.invoiceNo} · {selected.institutionName}
                  </p>
                  <h2 className="font-heading text-xl font-bold text-[#1B2321]">
                    {selected.studentName}
                  </h2>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-[#4B5955]">Submitted Amount</p>
                  <p className="font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
                    {formatGhs(selected.amountPesewas)}
                  </p>
                </div>
              </div>

              <dl className="grid gap-3 grid-cols-1 sm:grid-cols-2 text-sm">
                <div className="rounded-[10px] bg-[#FAF6EF] p-3">
                  <dt className="text-xs text-[#4B5955]">Payment Channel &amp; Method</dt>
                  <dd className="font-semibold uppercase mt-0.5">
                    {selected.channel} · {selected.method}
                  </dd>
                </div>
                <div className="rounded-[10px] bg-[#FAF6EF] p-3">
                  <dt className="text-xs text-[#4B5955]">Gateway Status</dt>
                  <dd className="font-semibold capitalize mt-0.5">
                    {(selected.gatewayStatus ?? "pending").replace(/_/g, " ")}
                  </dd>
                </div>
                <div className="rounded-[10px] bg-[#FAF6EF] p-3">
                  <dt className="text-xs text-[#4B5955]">Reference / Proof</dt>
                  <dd className="font-mono text-xs font-semibold mt-0.5 break-all">
                    {selected.gatewayReference ?? selected.proofReference ?? "None provided"}
                  </dd>
                </div>
                <div className="rounded-[10px] bg-[#FAF6EF] p-3">
                  <dt className="text-xs text-[#4B5955]">Current Invoice Balance</dt>
                  <dd className="font-semibold tabular-nums mt-0.5">
                    {formatGhs(selected.invoiceBalancePesewas)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-[#4B5955] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Submitted {formatAccraDateTime(selected.createdAt)}</span>
              </p>

              {selected.decision === "pending" ? (
                selected.recordedBy === currentUserId ? (
                  <div className="rounded-[8px] border border-[#EBD2A4] bg-[#FBF1DF] p-4 text-sm text-[#7A4B07]">
                    <strong>Separation of duties:</strong> You recorded this payment, so a different authorised manager must approve or reject it.
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-[#F2ECE0] pt-4">
                    <div>
                      <label htmlFor="decisionNote" className="block text-sm font-medium mb-1">
                        Reconciliation note (required if rejecting)
                      </label>
                      <input
                        id="decisionNote"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. Matched to bank statement credit line"
                        className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide("approved")}
                        className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        <span>Approve &amp; Issue QR Receipt</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || note.trim().length < 3}
                        onClick={() => decide("rejected")}
                        className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-5 py-2 text-sm font-semibold text-[#8B2323] hover:bg-[#A32D2D] hover:text-white transition-colors disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Reject Payment</span>
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <div className="rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] p-4 space-y-2 text-sm">
                  <p className="font-semibold capitalize">
                    Decision: {selected.decision} (immutable)
                  </p>
                  {selected.decisionNote && (
                    <p className="text-xs text-[#4B5955]">Note: {selected.decisionNote}</p>
                  )}
                  {selected.receipt && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <Link
                        href={`/receipts/${selected.receipt.publicCode}`}
                        className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0E4A46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3835]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Print Official Receipt ({selected.receipt.receiptNo})</span>
                      </Link>
                      <Link
                        href={`/receipts/verify/${selected.receipt.publicCode}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4A46] underline"
                      >
                        <span>Public Verify</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
