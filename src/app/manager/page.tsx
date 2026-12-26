import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, LayoutGrid } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { BookingReviewList } from "@/components/manager/booking-review-list";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { formatGhs } from "@/lib/format";

export default async function ManagerOverviewPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "manager" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const pendingPayments = tewuEngine.payments.filter((p) => p.decision === "pending");
  const submittedBookings = tewuEngine.bookings.filter((b) => b.status === "submitted");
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
              Manager Operations Desk
            </h1>
            <p className="text-sm text-[#4B5955]">
              {tewuEngine.settings.activeSemesterName} · 79 Rooms · 150 Beds
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/manager/floor-map"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[8px] bg-[#0E4A46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A3835]"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Open Floor Map</span>
            </Link>
            <Link
              href="/manager/payments"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[8px] bg-[#B34E28] px-4 py-2 text-sm font-semibold text-white hover:bg-[#963F1E]"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>Payment Queue ({pendingPayments.length})</span>
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Occupied / Held Beds</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
              {ownerSummary.occupiedBeds} / {ownerSummary.heldBeds} held
            </p>
            <p className="text-xs text-[#4B5955]">of {ownerSummary.totalBeds} total beds</p>
          </div>
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Pending Payment Decisions</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#B34E28] tabular-nums">
              {pendingPayments.length}
            </p>
            <p className="text-xs text-[#4B5955]">Oldest-first approval queue</p>
          </div>
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">New Applications</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#8F5B0C] tabular-nums">
              {submittedBookings.length}
            </p>
            <p className="text-xs text-[#4B5955]">Awaiting review &amp; invoice</p>
          </div>
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Approved Revenue</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#2F7D4F] tabular-nums">
              {formatGhs(ownerSummary.approvedRevenuePesewas)}
            </p>
            <p className="text-xs text-[#4B5955]">Ledger verified</p>
          </div>
        </div>

        {/* Role-Controlled Two-Way Booking Mode */}
        <AllocationModeToggle initialMode={tewuEngine.settings.allocationMode} />

        {/* Applications Queue */}
        <section className="space-y-3">
          <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
            Student Applications
          </h2>
          <BookingReviewList bookings={enrichedBookings} />
        </section>
      </div>
    </AppShell>
  );
}
