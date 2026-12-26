"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FileText, Loader2, RotateCcw, XCircle } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime, formatGhs } from "@/lib/format";

interface Expense {
  id: string;
  category: string;
  amountPesewas: number;
  incurredOn: string;
  description: string;
  status: "pending" | "approved" | "rejected";
}

interface Refund {
  id: string;
  paymentId: string;
  studentName: string;
  amountPesewas: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export default function OwnerApprovalsPage() {
  const [tab, setTab] = useState<"expenses" | "refunds">("expenses");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/v1/owner/approvals", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Could not load approvals queue.");
      const json = await res.json();
      setExpenses(json.data.expenses ?? []);
      setRefunds(json.data.refunds ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load approvals queue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function decide(
    kind: "expense" | "refund",
    id: string,
    decision: "approved" | "rejected"
  ) {
    setBusyId(id);
    setFeedback(null);
    setError(null);
    try {
      const payload =
        kind === "expense"
          ? { kind, expenseId: id, decision }
          : { kind, refundId: id, decision };
      const res = await fetch("/api/v1/owner/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Decision could not be recorded.");
        return;
      }
      setFeedback(`${kind === "expense" ? "Expense" : "Refund"} ${decision} and audit-logged.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const pendingExp = expenses.filter((e) => e.status === "pending").length;
  const pendingRef = refunds.filter((r) => r.status === "pending").length;

  return (
    <AppShell role="owner" userName="Dr. Mensah-Bonsu">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              BR-06 Governance · Owner Sign-Off
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Expense &amp; Refund Approvals
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Review operational expenses and student refund requests submitted by the Hostel Manager.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Approval queues"
            className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "expenses"}
              onClick={() => setTab("expenses")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "expenses" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Expenses ({pendingExp})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "refunds"}
              onClick={() => setTab("refunds")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "refunds" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Refunds ({pendingRef})
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[12px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-3 text-xs font-medium text-[#1E5936]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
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

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-36 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-36 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          </div>
        ) : tab === "expenses" ? (
          expenses.length === 0 ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
              No expenses recorded yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {expenses.map((ex) => (
                <article
                  key={ex.id}
                  className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-[#0E4A46] shrink-0" aria-hidden="true" />
                        <span className="truncate">{ex.category}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#4B5955]">{ex.description}</p>
                      <p className="mt-1 text-[11px] text-[#4B5955] tabular-nums">
                        Date incurred: {ex.incurredOn}
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:block sm:text-right shrink-0 sm:space-y-1">
                      <p className="font-heading text-base font-extrabold text-[#0E4A46] tabular-nums">
                        {formatGhs(ex.amountPesewas)}
                      </p>
                      <StatusChip
                        label={ex.status}
                        tone={ex.status === "approved" ? "moss" : ex.status === "rejected" ? "brick" : "amber"}
                        icon={ex.status === "approved" ? "check" : "clock"}
                      />
                    </div>
                  </div>

                  {ex.status === "pending" && (
                    <div className="grid grid-cols-2 gap-2.5 border-t border-[#F2ECE0] pt-3">
                      <button
                        type="button"
                        disabled={busyId === ex.id}
                        onClick={() => void decide("expense", ex.id, "approved")}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                      >
                        {busyId === ex.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ex.id}
                        onClick={() => void decide("expense", ex.id, "rejected")}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : refunds.length === 0 ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-2">
            <RotateCcw className="mx-auto h-7 w-7 text-[#0E4A46]" aria-hidden="true" />
            <p className="font-heading text-base font-bold text-[#1B2321]">No refund requests</p>
            <p className="text-xs text-[#4B5955]">
              Student refund requests submitted by the Manager will appear here for Owner approval.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {refunds.map((r) => (
              <article
                key={r.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold text-[#1B2321] truncate">
                      {r.studentName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5955]">{r.reason}</p>
                    <p className="mt-1 text-[11px] text-[#4B5955] tabular-nums">
                      Requested {formatAccraDateTime(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:block sm:text-right shrink-0 sm:space-y-1">
                    <p className="font-heading text-base font-extrabold text-[#B34E28] tabular-nums">
                      {formatGhs(r.amountPesewas)}
                    </p>
                    <StatusChip
                      label={r.status}
                      tone={r.status === "approved" ? "moss" : r.status === "rejected" ? "brick" : "amber"}
                      icon={r.status === "approved" ? "check" : "clock"}
                    />
                  </div>
                </div>

                {r.status === "pending" && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-[#F2ECE0] pt-3">
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => void decide("refund", r.id, "approved")}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve Refund</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => void decide("refund", r.id, "rejected")}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
