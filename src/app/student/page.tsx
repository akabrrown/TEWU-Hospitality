import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BedDouble, CheckCircle2, CreditCard, Shirt, Wrench } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDate, formatGhs, hoursRemaining } from "@/lib/format";

const STEPS = [
  "Submitted",
  "Under review",
  "Approved",
  "Bed assigned",
  "Paid",
  "Checked in",
];

function computeStageIndex(
  bookingStatus?: string,
  hasAllocation?: boolean,
  paidPesewas = 0,
  checkedIn = false
): number {
  if (checkedIn) return 5;
  if (paidPesewas > 0 && hasAllocation) return 4;
  if (hasAllocation) return 3;
  if (bookingStatus === "approved" || bookingStatus === "confirmed") return 2;
  if (bookingStatus === "submitted" || bookingStatus === "needs_info") return 1;
  return 0;
}

export default async function StudentHomePage() {
  const session = await getServerSession();
  if (!session) redirect("/login");
  if (session.role !== "student" || !session.studentId) redirect("/login");

  const student = tewuEngine.students.find((s) => s.id === session.studentId)!;
  const booking = tewuEngine.bookings.find(
    (b) => b.studentId === student.id && b.semesterId === tewuEngine.settings.activeSemesterId
  );
  const allocation = tewuEngine.allocations.find(
    (a) =>
      a.studentId === student.id &&
      a.semesterId === tewuEngine.settings.activeSemesterId &&
      ["held", "confirmed", "active"].includes(a.status)
  );
  const invoice = booking
    ? tewuEngine.invoices.find((i) => i.bookingId === booking.id)
    : undefined;
  const balance = invoice ? tewuEngine.getInvoiceBalance(invoice.id) : null;
  const payments = tewuEngine.payments.filter((p) => p.studentId === student.id);
  const latestLaundry = tewuEngine.laundryRequests.find((l) => l.studentId === student.id);
  const openMaintenance = tewuEngine.maintenanceRequests.filter(
    (m) => m.reportedBy === session.userId && m.status !== "closed"
  );

  const completenessChecks = [
    Boolean(student.fullName),
    Boolean(student.institutionId),
    Boolean(student.studentNumber),
    Boolean(student.emergencyContactPhone),
    student.documentsUploaded.length > 0,
    student.documentsVerified,
  ];
  const completenessPct = Math.round(
    (completenessChecks.filter(Boolean).length / completenessChecks.length) * 100
  );

  const stageIdx = computeStageIndex(
    booking?.status,
    Boolean(allocation),
    balance?.paidPesewas ?? 0,
    allocation?.status === "active"
  );

  return (
    <AppShell role="student" userName={student.fullName}>
      <div className="space-y-6">
        {/* Top Status-First Card */}
        <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5955]">
                {tewuEngine.settings.activeSemesterName} · {student.institutionName}
              </p>
              <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
                {allocation
                  ? `Room ${allocation.roomNumber} · ${allocation.bedNumber}`
                  : booking
                    ? `Application ${booking.bookingNo}`
                    : "No application yet for this semester"}
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {allocation?.status === "active" && (
                  <StatusChip label="Checked in" tone="moss" icon="check" />
                )}
                {allocation?.status === "confirmed" && (
                  <StatusChip label="Bed confirmed · Ready for check-in" tone="teal" icon="bed" />
                )}
                {allocation?.status === "held" && allocation.holdExpiresAt && (
                  <StatusChip
                    label={`Bed held · ${hoursRemaining(allocation.holdExpiresAt)}h remaining`}
                    tone="amber"
                    icon="clock"
                  />
                )}
                {!allocation && booking && (
                  <StatusChip label={`Application ${booking.status}`} tone="amber" icon="clock" />
                )}
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2">
              {balance ? (
                <>
                  <span className="text-xs text-[#4B5955]">Outstanding balance</span>
                  <span className="font-heading text-3xl font-bold text-[#0E4A46] tabular-nums">
                    {formatGhs(balance.balancePesewas)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-[#4B5955]">Apply to lock your room rate</span>
              )}

              {/* Single Primary CTA */}
              {!booking ? (
                <Link
                  href="/student/apply"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#B34E28] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                >
                  <span>Start Application</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : balance && balance.balancePesewas > 0 ? (
                <Link
                  href="/student/pay"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#B34E28] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  <span>Pay Now (MoMo / Card)</span>
                </Link>
              ) : (
                <Link
                  href="/student/pay"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#0E4A46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                >
                  <span>View Receipts</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Horizontal Application Stepper */}
          {booking && (
            <div className="mt-6 border-t border-[#F2ECE0] pt-5">
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                {STEPS.map((label, idx) => {
                  const done = idx <= stageIdx;
                  return (
                    <li
                      key={label}
                      className={`rounded-[8px] border px-3 py-2 text-xs font-medium flex items-center gap-1.5 ${
                        done
                          ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
                          : "border-[#DFD6C5] bg-[#FAF6EF] text-[#4B5955]"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${done ? "text-[#2F7D4F]" : "text-[#DFD6C5]"}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>

        {/* Secondary Operational Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {/* Profile Completeness */}
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#1B2321]">Profile Readiness</h2>
              <span className="font-heading text-sm font-bold text-[#0E4A46] tabular-nums">
                {completenessPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F2ECE0] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2F7D4F]"
                style={{ width: `${completenessPct}%` }}
              />
            </div>
            <p className="text-xs text-[#4B5955]">
              {student.documentsVerified
                ? "Identity and admission documents verified by management."
                : "Upload your Ghana Card and Admission Letter for manager verification."}
            </p>
          </section>

          {/* Laundry Status */}
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-2">
                <Shirt className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                <span>Laundry</span>
              </h2>
              {latestLaundry && (
                <StatusChip
                  label={latestLaundry.status}
                  tone={latestLaundry.status === "ready" ? "moss" : "teal"}
                  icon="clock"
                />
              )}
            </div>
            <p className="text-xs text-[#4B5955]">
              {latestLaundry
                ? `${latestLaundry.itemCount} items · Tag ${latestLaundry.tagNo ?? "Pending"}`
                : "No active laundry batch. Submit a pickup request anytime."}
            </p>
            <Link href="/student/laundry" className="inline-block text-xs font-semibold text-[#0E4A46] hover:underline">
              Open Laundry →
            </Link>
          </section>

          {/* Maintenance */}
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                <span>Maintenance</span>
              </h2>
              <span className="text-xs font-semibold text-[#4B5955] tabular-nums">
                {openMaintenance.length} open
              </span>
            </div>
            <p className="text-xs text-[#4B5955]">
              {openMaintenance[0]
                ? `${openMaintenance[0].category}: ${openMaintenance[0].description}`
                : "Everything in your room working well? Report faults anytime."}
            </p>
            <Link href="/student/maintenance" className="inline-block text-xs font-semibold text-[#0E4A46] hover:underline">
              Report an Issue →
            </Link>
          </section>
        </div>

        {/* Recent Payments */}
        {payments.length > 0 && (
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">Recent Payments</h2>
              <Link href="/student/pay" className="text-xs font-semibold text-[#0E4A46] hover:underline">
                View 4-Step Timeline →
              </Link>
            </div>
            <div className="divide-y divide-[#F2ECE0] text-sm">
              {payments.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium text-[#1B2321]">
                      {p.method.toUpperCase()} · {formatGhs(p.amountPesewas)}
                    </p>
                    <p className="text-xs text-[#4B5955]">{formatAccraDate(p.createdAt)}</p>
                  </div>
                  <StatusChip
                    label={
                      p.decision === "approved"
                        ? "Approved"
                        : p.decision === "rejected"
                          ? "Rejected"
                          : "With management"
                    }
                    tone={
                      p.decision === "approved"
                        ? "moss"
                        : p.decision === "rejected"
                          ? "brick"
                          : "amber"
                    }
                    icon={p.decision === "approved" ? "check" : p.decision === "rejected" ? "x" : "clock"}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bed Details Footer Note */}
        {allocation && (
          <div className="rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/60 p-4 flex items-center gap-3 text-xs text-[#4B5955]">
            <BedDouble className="h-4 w-4 text-[#0E4A46] shrink-0" aria-hidden="true" />
            <span>
              Stay period: {formatAccraDate(allocation.startsOn)} to {formatAccraDate(allocation.endsOn)}.
              Bookings do not auto-renew; apply fresh when the next semester window opens.
            </span>
          </div>
        )}
      </div>
    </AppShell>
  );
}
