import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CreditCard,
  FileText,
  LayoutGrid,
  Users,
  Wrench,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { BookingReviewList } from "@/components/manager/booking-review-list";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { BookingPeriodCard } from "@/components/settings/booking-period-card";
import { formatGhs } from "@/lib/format";

export default async function ManagerOverviewPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "manager" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const pendingPayments = tewuEngine.payments.filter((p) => p.decision === "pending");
  const submittedBookings = tewuEngine.bookings.filter((b) => b.status === "submitted");
  const pendingDocs = tewuEngine.documents.filter((d) => d.verificationStatus === "pending");
  const openTickets = tewuEngine.maintenanceRequests.filter(
    (m) => m.status === "open" || m.status === "in_progress"
  );
  const openComplaints = tewuEngine.complaints.filter((c) => c.status !== "resolved");
  const ownerSummary = tewuEngine.getOwnerSummary();

  const enrichedBookings = tewuEngine.bookings.map((b) => {
    const stu = tewuEngine.students.find((s) => s.id === b.studentId);
    return {
      id: b.id,
      bookingNo: b.bookingNo,
      studentName: stu?.fullName ?? "Student",
      institutionName: stu?.institutionName ?? "",
      categorySlug: b.categorySlug,
      status: b.status,
      priceSnapshotPesewas: b.priceSnapshotPesewas,
      submittedAt: b.submittedAt,
    };
  });

  return (
    <AppShell
      role={session.role}
      userName={session.name}
      pendingCount={pendingPayments.length + submittedBookings.length}
    >
      <div className="space-y-6">
        {/* Deep Teal Command Banner */}
        <section className="rounded-[20px] bg-[#0E4A46] p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                {tewuEngine.settings.activeSemesterName} · Kinshasha Avenue
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                Hostel Manager Desk
              </h1>
              <p className="text-sm text-white/80">
                79 Rooms · 150 Beds · {ownerSummary.occupancyPercent}% occupied
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 w-full sm:w-auto">
              <Link
                href="/manager/floor-map"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white/14 px-4 sm:px-5 text-xs font-semibold text-white hover:bg-white/22 transition-colors"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Floor Map</span>
              </Link>
              <Link
                href="/manager/payments"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Payments ({pendingPayments.length})</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Live KPI Grid */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Occupancy",
              value: `${ownerSummary.occupiedBeds}/${ownerSummary.totalBeds}`,
              sub: `${ownerSummary.heldBeds} held · ${ownerSummary.occupancyPercent}%`,
              href: "/manager/floor-map",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Payment Queue",
              value: String(pendingPayments.length),
              sub: "Oldest-first review",
              href: "/manager/payments",
              tone: pendingPayments.length > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]",
            },
            {
              label: "Approved Revenue",
              value: formatGhs(ownerSummary.approvedRevenuePesewas),
              sub: `${formatGhs(ownerSummary.totalArrearsPesewas)} arrears`,
              href: "/manager/reconciliation",
              tone: "text-[#2F7D4F]",
            },
            {
              label: "Needs Action",
              value: String(submittedBookings.length + pendingDocs.length + openTickets.length),
              sub: `${pendingDocs.length} docs · ${openTickets.length} faults`,
              href: "/manager/students",
              tone: "text-[#8F5B0C]",
            },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-[16px] border border-[#DFD6C5] bg-white p-4 sm:p-5 transition-all hover:border-[#0E4A46] hover:shadow-sm"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B5955]">
                {stat.label}
              </p>
              <p className={`mt-2 font-heading text-xl sm:text-2xl font-extrabold tabular-nums truncate ${stat.tone}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-[#4B5955] flex items-center justify-between gap-1">
                <span className="truncate">{stat.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </p>
            </Link>
          ))}
        </section>

        {/* Manager Quick Shortcuts */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              href: "/manager/students",
              title: "Students & Docs",
              desc: `${pendingDocs.length} pending verify`,
              icon: Users,
            },
            {
              href: "/manager/maintenance",
              title: "Maintenance",
              desc: `${openTickets.length} faults · ${openComplaints.length} cases`,
              icon: Wrench,
            },
            {
              href: "/manager/expenses",
              title: "Expenses",
              desc: "Costs & refunds",
              icon: FileText,
            },
            {
              href: "/manager/announcements",
              title: "Announcements",
              desc: "Broadcast notice",
              icon: Bell,
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex items-center gap-3 rounded-[14px] border border-[#DFD6C5] bg-white p-3.5 hover:border-[#0E4A46] transition-colors"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2ECE0] text-[#0E4A46]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="font-heading text-xs sm:text-sm font-bold text-[#1B2321] truncate">
                    {tile.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#4B5955] truncate">{tile.desc}</p>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Role-Controlled Two-Way Booking Mode & Booking Period Banner */}
        <AllocationModeToggle initialMode={tewuEngine.settings.allocationMode} />
        <BookingPeriodCard
          initialYear={tewuEngine.settings.activeAcademicYear}
          initialLabel={tewuEngine.settings.activeSemesterName}
        />

        {/* Applications Queue */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
              Student Applications ({enrichedBookings.length})
            </h2>
            <span className="text-xs text-[#4B5955]">
              {submittedBookings.length} awaiting review
            </span>
          </div>
          <BookingReviewList bookings={enrichedBookings} />
        </section>
      </div>
    </AppShell>
  );
}
