import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { computeDailyReconciliation } from "@/lib/payments/paystack";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime, formatGhs } from "@/lib/format";

export default async function ReconciliationPage() {
  const session = await getServerSession();
  if (
    !session ||
    (session.role !== "manager" && session.role !== "owner" && session.role !== "super_admin")
  ) {
    redirect("/login");
  }

  const summary = computeDailyReconciliation(tewuEngine.payments);

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
              Daily Gateway Reconciliation
            </h1>
            <p className="text-sm text-[#4B5955]">
              Compares Paystack settled/confirmed payments against management-approved ledger entries.
            </p>
          </div>
          <StatusChip
            label={summary.status === "matched" ? "Balanced (GH₵ 0.00 diff)" : "Unmatched items flagged"}
            tone={summary.status === "matched" ? "moss" : "amber"}
            icon={summary.status === "matched" ? "check" : "alert"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#4B5955]">Paystack Confirmed</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#0E4A46] tabular-nums truncate">
              {formatGhs(summary.gatewayConfirmedPesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#4B5955]">Approved Online</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#2F7D4F] tabular-nums truncate">
              {formatGhs(summary.approvedOnlinePesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#4B5955]">Unmatched Delta</p>
            <p
              className={`mt-1 font-heading text-lg sm:text-2xl font-extrabold tabular-nums truncate ${
                summary.unmatchedPesewas === 0 ? "text-[#2F7D4F]" : "text-[#8F5B0C]"
              }`}
            >
              {formatGhs(summary.unmatchedPesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#4B5955]">Approved Offline</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#1B2321] tabular-nums truncate">
              {formatGhs(summary.approvedOfflinePesewas)}
            </p>
          </div>
        </div>

        <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Unmatched Gateway Payments
            </h2>
            {session.role === "manager" && summary.unmatchedPayments.length > 0 && (
              <Link
                href="/manager/payments"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B34E28] hover:underline"
              >
                <span>Review in Payment Queue</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {summary.unmatchedPayments.length === 0 ? (
            <div className="flex items-center gap-2 rounded-[8px] bg-[#E6F3EB] px-4 py-3 text-sm text-[#1E5936]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>All gateway-confirmed payments are reconciled and approved.</span>
            </div>
          ) : (
            <div className="divide-y divide-[#F2ECE0] text-sm">
              {summary.unmatchedPayments.map((p) => {
                const stu = tewuEngine.students.find((s) => s.id === p.studentId);
                return (
                  <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertCircle className="mt-0.5 h-4 w-4 text-[#8F5B0C] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1B2321]">
                          {stu?.fullName ?? "Student"} ·{" "}
                          <span className="font-mono text-xs text-[#4B5955] break-all">
                            {p.gatewayReference ?? p.id}
                          </span>
                        </p>
                        <p className="text-xs text-[#4B5955]">
                          Confirmed by Paystack · {formatAccraDateTime(p.createdAt)} · Decision:{" "}
                          <strong>{p.decision}</strong>
                        </p>
                      </div>
                    </div>
                    <span className="font-heading font-bold text-[#0E4A46] tabular-nums">
                      {formatGhs(p.amountPesewas)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
