import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Megaphone,
  QrCode,
  Shield,
  Shirt,
  Wrench,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { getCategoryBySlug, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDate, formatGhs, hoursRemaining } from "@/lib/format";

const ROOM_PHOTOS: Record<RoomCategorySlug, string> = {
  "2-in-1-standard":
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=85",
  "1-in-1-standard":
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=85",
  "2-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=85",
  "1-in-1-standard-kitchen":
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=85",
  "2-in-1-big-kitchen":
    "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=85",
};

const STEPS = [
  "Applied",
  "Reviewed",
  "Approved",
  "Bed Assigned",
  "Paid",
  "Checked In",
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
  const latestReceipt = payments
    .map((p) => tewuEngine.receipts.find((r) => r.paymentId === p.id))
    .find(Boolean);
  const latestLaundry = tewuEngine.laundryRequests.find((l) => l.studentId === student.id);
  const openMaintenance = tewuEngine.maintenanceRequests.filter(
    (m) => m.reportedBy === session.userId && m.status !== "closed"
  );

  const category = booking ? getCategoryBySlug(booking.categorySlug) : null;
  const heroPhoto = booking
    ? ROOM_PHOTOS[booking.categorySlug]
    : "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=85";

  const firstName = student.fullName.split(" ")[0] ?? student.fullName;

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

  const paidPercent =
    balance && balance.chargedPesewas > 0
      ? Math.min(100, Math.round((balance.paidPesewas / balance.chargedPesewas) * 100))
      : 0;

  return (
    <AppShell role="student" userName={student.fullName}>
      <div className="space-y-6">
        {/* Personal Greeting Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              {tewuEngine.settings.activeSemesterName}
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Welcome back, {firstName}.
            </h1>
          </div>
          <p className="text-xs font-medium text-[#4B5955]">
            {student.institutionName} · <span className="tabular-nums">{student.studentNumber}</span>
          </p>
        </div>

        {/* Signature Photo-Led Residence Hero Card */}
        <section className="overflow-hidden rounded-[16px] border border-[#DFD6C5] bg-white shadow-[0_6px_24px_rgba(14,74,70,0.06)] grid lg:grid-cols-12">
          {/* Room Visual */}
          <div className="relative lg:col-span-5 min-h-[220px] lg:min-h-[280px] bg-[#0E4A46]">
            <Image
              src={heroPhoto}
              alt={category ? category.name : "Tewu Hospitality Residence"}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute top-4 left-4">
              {allocation?.status === "active" && (
                <StatusChip label="Checked in" tone="moss" icon="check" />
              )}
              {allocation?.status === "confirmed" && (
                <StatusChip label="Bed confirmed" tone="teal" icon="bed" />
              )}
              {allocation?.status === "held" && allocation.holdExpiresAt && (
                <StatusChip
                  label={`Held · ${hoursRemaining(allocation.holdExpiresAt)}h left`}
                  tone="amber"
                  icon="clock"
                />
              )}
              {!allocation && booking && (
                <StatusChip label={`Application ${booking.status}`} tone="amber" icon="clock" />
              )}
              {!booking && (
                <StatusChip label="Admissions open" tone="moss" icon="bed" />
              )}
            </div>

            <div className="absolute inset-x-4 bottom-4 text-white">
              <p className="text-[11px] uppercase tracking-[0.14em] text-white/80">
                {category ? category.name : "Kinshasha Avenue · Accra"}
              </p>
              <p className="font-heading text-2xl font-bold leading-tight">
                {allocation
                  ? `Room ${allocation.roomNumber} · ${allocation.bedNumber}`
                  : booking
                    ? `Booking ${booking.bookingNo}`
                    : "Choose Your Room & Bed"}
              </p>
            </div>
          </div>

          {/* Financial & Action Right Panel */}
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#4B5955]">
                  {balance ? "Outstanding balance" : "Room reservation"}
                </p>
                <p className="font-heading text-3xl sm:text-4xl font-bold text-[#0E4A46] tabular-nums">
                  {balance ? formatGhs(balance.balancePesewas) : "From GH₵ 10,000"}
                </p>
                {balance && (
                  <p className="text-xs text-[#4B5955] tabular-nums">
                    Approved paid: <strong className="text-[#2F7D4F]">{formatGhs(balance.paidPesewas)}</strong> of{" "}
                    {formatGhs(balance.chargedPesewas)} ({paidPercent}%)
                  </p>
                )}
              </div>

              {/* Primary Action */}
              <div className="flex flex-wrap gap-2">
                {!booking ? (
                  <Link
                    href="/student/apply"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                  >
                    <span>Book Your Bed</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : balance && balance.balancePesewas > 0 ? (
                  <Link
                    href="/student/pay"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>Pay Balance</span>
                  </Link>
                ) : latestReceipt ? (
                  <Link
                    href={`/receipts/${latestReceipt.publicCode}`}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0E4A46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    <span>Print Official Receipt</span>
                  </Link>
                ) : (
                  <Link
                    href="/student/pay"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0E4A46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                  >
                    <span>Payments &amp; Timeline</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {/* Payment Progress Bar */}
            {balance && (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-[#F2ECE0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2F7D4F] transition-all"
                    style={{ width: `${paidPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#4B5955]">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {allocation
                      ? `${formatAccraDate(allocation.startsOn)} – ${formatAccraDate(allocation.endsOn)}`
                      : "2026/2027 Semester 1"}
                  </span>
                  <span>No auto-renewal · Re-apply each semester</span>
                </div>
              </div>
            )}

            {/* Connected Stay Stepper */}
            {booking && (
              <div className="border-t border-[#F2ECE0] pt-4">
                <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {STEPS.map((label, idx) => {
                    const done = idx <= stageIdx;
                    return (
                      <li key={label} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            done ? "bg-[#0E4A46]" : "bg-[#E6DEC9]"
                          }`}
                        />
                        <span
                          className={`flex items-center gap-1 text-[11px] font-medium truncate ${
                            done ? "text-[#0E4A46] font-semibold" : "text-[#4B5955]"
                          }`}
                        >
                          {done && <CheckCircle2 className="h-3 w-3 shrink-0 text-[#2F7D4F]" />}
                          <span className="truncate">{label}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* Quick Actions Strip */}
        <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              href: "/student/apply",
              title: booking ? "My Booking" : "Book a Room",
              sub: booking ? booking.bookingNo : "Pick open bed",
              icon: FileCheck2,
            },
            {
              href: "/student/pay",
              title: "Pay & Receipts",
              sub: payments.length > 0 ? `${payments.length} recorded` : "MoMo or card",
              icon: CreditCard,
            },
            {
              href: "/student/laundry",
              title: "Laundry",
              sub: latestLaundry ? `${latestLaundry.status} · ${latestLaundry.itemCount} items` : "Request pickup",
              icon: Shirt,
            },
            {
              href: "/student/maintenance",
              title: "Maintenance",
              sub: openMaintenance.length > 0 ? `${openMaintenance.length} open ticket` : "Report a fault",
              icon: Wrench,
            },
          ].map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="group rounded-[14px] border border-[#DFD6C5] bg-white p-4 hover:border-[#0E4A46] hover:shadow-[0_4px_16px_rgba(14,74,70,0.06)] transition-all flex flex-col justify-between gap-3"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F2ECE0] text-[#0E4A46] group-hover:bg-[#0E4A46] group-hover:text-white transition-colors">
                <tile.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-sm font-bold text-[#1B2321]">{tile.title}</p>
                <p className="text-xs text-[#4B5955] capitalize truncate">{tile.sub}</p>
              </div>
            </Link>
          ))}
        </section>

        {/* Bottom 2-Column Resident Hub */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Recent Payments & QR Receipts */}
          <section className="lg:col-span-7 rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Recent Payments &amp; Receipts
              </h2>
              <Link href="/student/pay" className="text-xs font-semibold text-[#0E4A46] hover:underline">
                View all →
              </Link>
            </div>

            {payments.length === 0 ? (
              <div className="rounded-[10px] bg-[#FAF6EF] p-5 text-sm text-[#4B5955] flex items-center justify-between gap-3">
                <span>No payments yet. Submit Mobile Money, card, or bank proof once invoiced.</span>
                <Link
                  href="/student/pay"
                  className="shrink-0 rounded-full bg-[#0E4A46] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Open Pay
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#F2ECE0]">
                {payments.map((p) => {
                  const rec = tewuEngine.receipts.find((r) => r.paymentId === p.id);
                  return (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-heading text-sm font-bold text-[#1B2321] tabular-nums">
                          {formatGhs(p.amountPesewas)}{" "}
                          <span className="font-sans text-xs font-normal text-[#4B5955] uppercase">
                            · {p.method}
                          </span>
                        </p>
                        <p className="text-xs text-[#4B5955]">{formatAccraDate(p.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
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
                        {rec && (
                          <Link
                            href={`/receipts/${rec.publicCode}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3 py-1 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
                          >
                            <QrCode className="h-3 w-3" />
                            <span>Receipt</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Profile Readiness & Residence Info */}
          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                  <span>Profile Verification</span>
                </h2>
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
                  ? "Ghana Card and admission letter verified by hostel management."
                  : "Upload your Ghana Card and admission letter to unlock check-in."}
              </p>
              <Link href="/student/privacy" className="inline-block text-xs font-semibold text-[#0E4A46] hover:underline">
                Manage privacy &amp; consents →
              </Link>
            </section>

            <section className="rounded-[14px] bg-[#0E4A46] p-5 text-white space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EBD2A4]">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Residence Notice</span>
              </p>
              <p className="font-heading text-sm font-bold">
                2026/2027 Key Handover &amp; Check-In
              </p>
              <p className="text-xs text-white/85 leading-relaxed">
                Bring your official QR receipt and student ID to the Kinshasha Avenue porter desk between 08:00 and 20:00 for instant key handover.
              </p>
              <div className="pt-1 flex items-center gap-3 text-xs text-[#EBD2A4]">
                <BedDouble className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Need help? Call +233 24 410 0001</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
