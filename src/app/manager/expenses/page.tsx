"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FileText, Loader2, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { recordExpenseSchema, requestRefundSchema } from "@/lib/domain/schemas";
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

interface ApprovedPayment {
  id: string;
  studentName: string;
  amountPesewas: number;
  method: string;
}

type ExpenseCategory =
  | "Utilities (ECG & Water)"
  | "Maintenance Supplies"
  | "Generator & Fuel"
  | "Cleaning & Sanitation"
  | "Security & Operations"
  | "Internet & Telecoms"
  | "Other";

export default function ManagerExpensesPage() {
  const [tab, setTab] = useState<"expenses" | "refunds">("expenses");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [approvedPayments, setApprovedPayments] = useState<ApprovedPayment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [expForm, setExpForm] = useState({
    category: "Utilities (ECG & Water)" as ExpenseCategory,
    amountGhs: "",
    incurredOn: new Date().toISOString().slice(0, 10),
    description: "",
  });
  const [expErrors, setExpErrors] = useState<Record<string, string | undefined>>({});

  const [refForm, setRefForm] = useState({
    paymentId: "",
    amountGhs: "",
    reason: "",
  });
  const [refErrors, setRefErrors] = useState<Record<string, string | undefined>>({});

  async function load() {
    try {
      const res = await fetch("/api/v1/manager/expenses", { credentials: "same-origin" });
      if (!res.ok) return;
      const json = await res.json();
      setExpenses(json.data.expenses ?? []);
      setRefunds(json.data.refunds ?? []);
      const pays = (json.data.approvedPayments ?? []) as ApprovedPayment[];
      setApprovedPayments(pays);
      setRefForm((prev) => (prev.paymentId || !pays[0] ? prev : { ...prev, paymentId: pays[0].id }));
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = recordExpenseSchema.safeParse({
      ...expForm,
      amountGhs: Number(expForm.amountGhs),
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setExpErrors({
        amountGhs: errs.amountGhs?.[0],
        incurredOn: errs.incurredOn?.[0],
        description: errs.description?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/manager/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "expense", ...parsed.data }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not record expense.");
        return;
      }
      setFeedback("Expense recorded and queued for Owner approval.");
      setExpForm((p) => ({ ...p, amountGhs: "", description: "" }));
      setExpErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = requestRefundSchema.safeParse({
      ...refForm,
      amountGhs: Number(refForm.amountGhs),
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setRefErrors({
        paymentId: errs.paymentId?.[0],
        amountGhs: errs.amountGhs?.[0],
        reason: errs.reason?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/manager/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "refund", ...parsed.data }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not submit refund request.");
        return;
      }
      setFeedback("Refund request submitted for Owner sign-off (BR-06).");
      setRefForm((p) => ({ ...p, amountGhs: "", reason: "" }));
      setRefErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="manager" userName="Kwesi Boateng">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Finance Controls · Owner Sign-Off Required
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Expenses &amp; Refund Requests
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Log operational hostel costs and initiate student refund requests for Owner approval.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Expenses and refunds"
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
              Expenses ({expenses.length})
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
              Refunds ({refunds.length})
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

        {tab === "expenses" ? (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={submitExpense}
              noValidate
              className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Record Operational Expense</span>
              </h2>

              <div>
                <label htmlFor="eCat" className="block text-xs font-semibold mb-1">
                  Category
                </label>
                <select
                  id="eCat"
                  value={expForm.category}
                  onChange={(e) =>
                    setExpForm((p) => ({ ...p, category: e.target.value as ExpenseCategory }))
                  }
                  className={fieldInputClass(false)}
                >
                  <option value="Utilities (ECG & Water)">Utilities (ECG &amp; Water)</option>
                  <option value="Maintenance Supplies">Maintenance Supplies</option>
                  <option value="Generator & Fuel">Generator &amp; Fuel</option>
                  <option value="Cleaning & Sanitation">Cleaning &amp; Sanitation</option>
                  <option value="Security & Operations">Security &amp; Operations</option>
                  <option value="Internet & Telecoms">Internet &amp; Telecoms</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="eAmt" className="block text-xs font-semibold mb-1">
                    Amount (GH₵)
                  </label>
                  <input
                    id="eAmt"
                    type="number"
                    min="1"
                    step="0.01"
                    value={expForm.amountGhs}
                    onChange={(e) => {
                      setExpForm((p) => ({ ...p, amountGhs: e.target.value }));
                      if (expErrors.amountGhs) setExpErrors((p) => ({ ...p, amountGhs: undefined }));
                    }}
                    placeholder="450.00"
                    className={fieldInputClass(Boolean(expErrors.amountGhs))}
                  />
                  <FieldError id="eAmt-err" message={expErrors.amountGhs} />
                </div>
                <div>
                  <label htmlFor="eDate" className="block text-xs font-semibold mb-1">
                    Date incurred
                  </label>
                  <input
                    id="eDate"
                    type="date"
                    value={expForm.incurredOn}
                    onChange={(e) => setExpForm((p) => ({ ...p, incurredOn: e.target.value }))}
                    className={fieldInputClass(Boolean(expErrors.incurredOn))}
                  />
                  <FieldError id="eDate-err" message={expErrors.incurredOn} />
                </div>
              </div>

              <div>
                <label htmlFor="eDesc" className="block text-xs font-semibold mb-1">
                  Description &amp; receipt ref
                </label>
                <textarea
                  id="eDesc"
                  rows={3}
                  value={expForm.description}
                  onChange={(e) => {
                    setExpForm((p) => ({ ...p, description: e.target.value }));
                    if (expErrors.description) setExpErrors((p) => ({ ...p, description: undefined }));
                  }}
                  placeholder="e.g. Diesel refill for standby generator (Vendor receipt #441)"
                  className={`${fieldInputClass(Boolean(expErrors.description))} py-2.5`}
                />
                <FieldError id="eDesc-err" message={expErrors.description} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Submit Expense</span>
              </button>
            </form>

            <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Recorded Expenses
              </h2>
              <ul className="divide-y divide-[#F2ECE0]">
                {expenses.map((ex) => (
                  <li key={ex.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1B2321]">{ex.category}</p>
                      <p className="text-xs text-[#4B5955]">{ex.description}</p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">{ex.incurredOn}</p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                        {formatGhs(ex.amountPesewas)}
                      </span>
                      <StatusChip
                        label={ex.status}
                        tone={ex.status === "approved" ? "moss" : ex.status === "rejected" ? "brick" : "amber"}
                        icon={ex.status === "approved" ? "check" : "clock"}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={submitRefund}
              noValidate
              className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
                <span>Request Student Refund</span>
              </h2>

              <div>
                <label htmlFor="rPay" className="block text-xs font-semibold mb-1">
                  Approved payment
                </label>
                <select
                  id="rPay"
                  value={refForm.paymentId}
                  onChange={(e) => setRefForm((p) => ({ ...p, paymentId: e.target.value }))}
                  className={fieldInputClass(Boolean(refErrors.paymentId))}
                >
                  {approvedPayments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.studentName} · {formatGhs(p.amountPesewas)} ({p.method})
                    </option>
                  ))}
                </select>
                <FieldError id="rPay-err" message={refErrors.paymentId} />
              </div>

              <div>
                <label htmlFor="rAmt" className="block text-xs font-semibold mb-1">
                  Refund amount (GH₵)
                </label>
                <input
                  id="rAmt"
                  type="number"
                  min="1"
                  step="0.01"
                  value={refForm.amountGhs}
                  onChange={(e) => {
                    setRefForm((p) => ({ ...p, amountGhs: e.target.value }));
                    if (refErrors.amountGhs) setRefErrors((p) => ({ ...p, amountGhs: undefined }));
                  }}
                  placeholder="1000.00"
                  className={fieldInputClass(Boolean(refErrors.amountGhs))}
                />
                <FieldError id="rAmt-err" message={refErrors.amountGhs} />
              </div>

              <div>
                <label htmlFor="rReason" className="block text-xs font-semibold mb-1">
                  Refund justification
                </label>
                <textarea
                  id="rReason"
                  rows={3}
                  value={refForm.reason}
                  onChange={(e) => {
                    setRefForm((p) => ({ ...p, reason: e.target.value }));
                    if (refErrors.reason) setRefErrors((p) => ({ ...p, reason: undefined }));
                  }}
                  placeholder="Explain withdrawal, overpayment, or security deposit return..."
                  className={`${fieldInputClass(Boolean(refErrors.reason))} py-2.5`}
                />
                <FieldError id="rReason-err" message={refErrors.reason} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Submit Refund for Owner Approval</span>
              </button>
            </form>

            <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Refund Requests ({refunds.length})
              </h2>
              {refunds.length === 0 ? (
                <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                  No refund requests submitted yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {refunds.map((r) => (
                    <li key={r.id} className="py-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#1B2321]">
                          {r.studentName} · {formatGhs(r.amountPesewas)}
                        </p>
                        <StatusChip
                          label={r.status}
                          tone={r.status === "approved" ? "moss" : r.status === "rejected" ? "brick" : "amber"}
                          icon={r.status === "approved" ? "check" : "clock"}
                        />
                      </div>
                      <p className="text-xs text-[#4B5955]">{r.reason}</p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">
                        Requested {formatAccraDateTime(r.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
