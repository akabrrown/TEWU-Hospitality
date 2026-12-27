"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Landmark, Loader2, QrCode, XCircle } from "lucide-react";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

interface PaymentItem {
  id: string;
  amountPesewas: number;
  method: string;
  channel: string;
  gatewayStatus: string;
  gatewayReference?: string;
  decision: string;
  decisionNote?: string;
  proofReference?: string;
  createdAt: string;
  decidedAt?: string;
  receipt?: {
    receiptNo: string;
    publicCode: string;
    issuedAt: string;
  } | null;
}

export function PaymentHub({
  invoiceId,
  invoiceNo,
  chargedPesewas,
  paidPesewas,
  balancePesewas,
  initialPayments,
}: {
  invoiceId?: string;
  invoiceNo?: string;
  chargedPesewas: number;
  paidPesewas: number;
  balancePesewas: number;
  initialPayments: PaymentItem[];
}) {
  const router = useRouter();
  const [bankChannel, setBankChannel] = useState<"transfer" | "branch_deposit">("transfer");
  const [amountGhs, setAmountGhs] = useState(
    balancePesewas > 0 ? String(balancePesewas / 100) : ""
  );
  const [proofRef, setProofRef] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string; proofRef?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const minDepositPesewas = Math.min(balancePesewas, Math.ceil(chargedPesewas * 0.5));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!invoiceId) return;
    const pesewas = Math.round(Number(amountGhs) * 100);
    const nextErrs: { amount?: string; proofRef?: string } = {};
    if (!Number.isFinite(pesewas) || pesewas < 100) {
      nextErrs.amount = "Enter a valid amount of at least GH₵ 1.00.";
    }
    if (proofRef.trim().length < 4) {
      nextErrs.proofRef = "Enter your bank transfer reference or teller slip number (min 4 characters).";
    }
    if (nextErrs.amount || nextErrs.proofRef) {
      setFieldErrors(nextErrs);
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/v1/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amountPesewas: pesewas,
          method: "bank_transfer",
          channel: "offline",
          proofReference: `${bankChannel === "branch_deposit" ? "SLIP" : "TRF"}: ${proofRef.trim()}`,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Bank payment proof could not be submitted.");
        return;
      }
      setSuccessMsg(
        "Bank payment proof submitted. Management will verify against the bank statement and issue your official QR receipt."
      );
      setProofRef("");
      router.refresh();
    } catch {
      setError("Network error while submitting bank payment proof.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
          Payments &amp; Official Receipts
        </h1>
        <p className="text-sm text-[#4B5955]">
          Every payment goes through management approval before updating your balance and issuing a QR receipt.
        </p>
      </div>

      {/* Invoice Summary Bar */}
      {invoiceId ? (
        <div className="grid gap-4 sm:grid-cols-3 rounded-[10px] border border-[#DFD6C5] bg-white p-5">
          <div>
            <p className="text-xs text-[#4B5955]">Invoice ({invoiceNo})</p>
            <p className="font-heading text-xl font-bold text-[#1B2321] tabular-nums">
              {formatGhs(chargedPesewas)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4B5955]">Approved Payments</p>
            <p className="font-heading text-xl font-bold text-[#2F7D4F] tabular-nums">
              {formatGhs(paidPesewas)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#4B5955]">Outstanding Balance</p>
            <p className="font-heading text-xl font-bold text-[#0E4A46] tabular-nums">
              {formatGhs(balancePesewas)}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 text-sm text-[#4B5955]">
          Your invoice will be generated automatically once management approves your accommodation application.
        </div>
      )}

      {/* Bank Payment Proof Form */}
      {invoiceId && balancePesewas > 0 && (
        <form onSubmit={handleSubmit} noValidate className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 space-y-5">
          <h2 className="font-heading text-lg font-bold text-[#0E4A46] flex items-center gap-2">
            <Landmark className="h-5 w-5" aria-hidden="true" />
            <span>Submit Bank Payment</span>
          </h2>

          <div className="rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 py-3 text-xs text-[#4B5955] leading-relaxed">
            Payments are accepted strictly via <strong className="text-[#1B2321]">Bank Transfer</strong> or{" "}
            <strong className="text-[#1B2321]">Bank Branch Deposit</strong>. Confirm official Tewu Hospitality bank account details with the Client Service Desk (
            <a href="tel:+233275599559" className="font-semibold text-[#0E4A46] hover:underline">
              +233 27 559 9559
            </a>
            ) before paying, then enter your reference below.
          </div>

          {error && (
            <div role="alert" className="rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-2.5 text-sm text-[#8B2323]">
              {error}
            </div>
          )}
          {successMsg && (
            <div role="status" className="rounded-[8px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-2.5 text-sm text-[#1E5936]">
              {successMsg}
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              { id: "transfer", title: "Bank Transfer", sub: "Online banking / ACH / GIP" },
              { id: "branch_deposit", title: "Bank Branch Deposit", sub: "Teller pay-in slip at bank" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBankChannel(opt.id as "transfer" | "branch_deposit")}
                className={`rounded-[8px] border p-3.5 text-left transition-colors ${
                  bankChannel === opt.id
                    ? "border-[#0E4A46] bg-[#E4F0EF]/50 ring-1 ring-[#0E4A46]"
                    : "border-[#DFD6C5] bg-[#FAF6EF]"
                }`}
              >
                <span className="block text-sm font-semibold text-[#1B2321]">{opt.title}</span>
                <span className="block text-xs text-[#4B5955]">{opt.sub}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label htmlFor="amountGhs" className="block text-sm font-medium">
              Amount Paid (GH₵)
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAmountGhs(String(minDepositPesewas / 100))}
                className="rounded-[8px] border border-[#DFD6C5] bg-[#F2ECE0] px-3 py-1.5 text-xs font-medium hover:border-[#0E4A46]"
              >
                Min Deposit ({formatGhs(minDepositPesewas)})
              </button>
              <button
                type="button"
                onClick={() => setAmountGhs(String(balancePesewas / 100))}
                className="rounded-[8px] border border-[#DFD6C5] bg-[#F2ECE0] px-3 py-1.5 text-xs font-medium hover:border-[#0E4A46]"
              >
                Full Balance ({formatGhs(balancePesewas)})
              </button>
            </div>
            <input
              id="amountGhs"
              type="number"
              step="0.01"
              min="1"
              aria-invalid={Boolean(fieldErrors.amount)}
              aria-describedby={fieldErrors.amount ? "amount-err" : undefined}
              value={amountGhs}
              onChange={(e) => {
                setAmountGhs(e.target.value);
                if (fieldErrors.amount) setFieldErrors((p) => ({ ...p, amount: undefined }));
              }}
              className={fieldInputClass(Boolean(fieldErrors.amount), "sm:max-w-xs tabular-nums font-semibold")}
            />
            <FieldError id="amount-err" message={fieldErrors.amount} />
          </div>

          <div>
            <label htmlFor="proofRef" className="block text-sm font-medium mb-1">
              {bankChannel === "branch_deposit" ? "Bank teller slip number" : "Bank transfer reference"}
            </label>
            <input
              id="proofRef"
              aria-invalid={Boolean(fieldErrors.proofRef)}
              aria-describedby={fieldErrors.proofRef ? "proof-err" : undefined}
              placeholder={bankChannel === "branch_deposit" ? "e.g. GCB-SLIP-998120" : "e.g. GIP-TRF-20270814"}
              value={proofRef}
              onChange={(e) => {
                setProofRef(e.target.value);
                if (fieldErrors.proofRef) setFieldErrors((p) => ({ ...p, proofRef: undefined }));
              }}
              className={fieldInputClass(Boolean(fieldErrors.proofRef), "sm:max-w-md")}
            />
            <FieldError id="proof-err" message={fieldErrors.proofRef} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Submitting bank proof…</span>
              </>
            ) : (
              <span>Submit Bank Payment Proof</span>
            )}
          </button>
        </form>
      )}

      {/* 4-Step Payment Timeline (FR-F4) */}
      <section className="space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
          Payment History &amp; 4-Step Approval Timeline
        </h2>

        {initialPayments.length === 0 ? (
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 text-sm text-[#4B5955]">
            No payments recorded yet. Submitted payments and QR receipts appear here.
          </div>
        ) : (
          initialPayments.map((p) => {
            const gatewayDone = p.channel === "offline" || p.gatewayStatus === "confirmed";
            const approved = p.decision === "approved";
            const rejected = p.decision === "rejected";
            const steps = [
              { label: "Submitted", done: true, sub: formatAccraDateTime(p.createdAt) },
              {
                label: p.channel === "offline" ? "Proof attached" : "Gateway confirmed",
                done: gatewayDone,
                sub: p.gatewayReference ?? p.proofReference ?? "Offline receipt",
              },
              {
                label: "With management",
                done: gatewayDone,
                sub: approved || rejected ? "Reviewed" : "In approval queue",
              },
              {
                label: rejected ? "Rejected" : "Approved & Receipt",
                done: approved,
                failed: rejected,
                sub: p.decidedAt ? formatAccraDateTime(p.decidedAt) : "Awaiting manager",
              },
            ];

            return (
              <article key={p.id} className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-heading text-lg font-bold text-[#1B2321] tabular-nums">
                      {formatGhs(p.amountPesewas)}
                    </p>
                    <p className="text-xs text-[#4B5955] uppercase">
                      {p.method} · {p.channel}
                    </p>
                  </div>
                  <StatusChip
                    label={
                      approved
                        ? "Approved"
                        : rejected
                          ? "Rejected"
                          : "With management for approval"
                    }
                    tone={approved ? "moss" : rejected ? "brick" : "amber"}
                    icon={approved ? "check" : rejected ? "x" : "clock"}
                  />
                </div>

                <ol className="grid gap-2 sm:grid-cols-4">
                  {steps.map((s) => (
                    <li
                      key={s.label}
                      className={`rounded-[8px] border p-2.5 text-xs ${
                        s.failed
                          ? "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
                          : s.done
                            ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
                            : "border-[#DFD6C5] bg-[#FAF6EF] text-[#4B5955]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {s.failed ? (
                          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : s.done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{s.label}</span>
                      </div>
                      <p className="mt-1 text-[11px] opacity-85 truncate">{s.sub}</p>
                    </li>
                  ))}
                </ol>

                {rejected && p.decisionNote && (
                  <p className="text-xs text-[#8B2323] bg-[#FBEAEA] rounded-[8px] px-3 py-2">
                    <strong>Reason:</strong> {p.decisionNote}
                  </p>
                )}

                {p.receipt && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2ECE0] pt-3">
                    <div className="text-xs text-[#1B2321]">
                      <span className="font-semibold">Receipt {p.receipt.receiptNo}</span> · Code{" "}
                      <code className="rounded bg-[#F2ECE0] px-1.5 py-0.5 font-mono">
                        {p.receipt.publicCode}
                      </code>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/receipts/${p.receipt.publicCode}`}
                        className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0E4A46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
                      >
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Print QR Receipt</span>
                      </Link>
                      <Link
                        href={`/receipts/verify/${p.receipt.publicCode}`}
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#0E4A46] px-3 py-1.5 text-xs font-semibold text-[#0E4A46] hover:bg-[#0E4A46] hover:text-white transition-colors"
                      >
                        <span>Public Verify</span>
                      </Link>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
