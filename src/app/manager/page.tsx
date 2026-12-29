import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  FileText,
  LayoutGrid,
  Users,
  Wrench,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { svcGetFloorMap, svcGetSettings, svcListQuotes } from "@/lib/data/service";
import { AppShell } from "@/components/shell/app-shell";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { BookingPeriodCard } from "@/components/settings/booking-period-card";

export const dynamic = "force-dynamic";

export default async function ManagerOverviewPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "manager" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const hdrs = await headers();
  const host = hdrs.get("host");

  const [settings, floorMap, quotes] = await Promise.all([
    svcGetSettings(host),
    svcGetFloorMap(true, host),
    svcListQuotes(undefined, host),
  ]);

  const allBeds = floorMap.rooms.flatMap((r) => r.beds);
  const totalBeds = allBeds.length;
  const occupiedBeds = allBeds.filter((b) => b.state === "occupied").length;
  const heldBeds = allBeds.filter((b) => b.state === "held").length;
  const freeBeds = allBeds.filter((b) => b.state === "free").length;
  const occupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const needsQuoteCount = quotes.filter((q) =>
    ["quote_requested", "submitted", "needs_info"].includes(q.status)
  ).length;
  const awaitingBankCount = quotes.filter((q) =>
    ["quoted", "approved"].includes(q.status)
  ).length;
  const readyToAllocateCount = quotes.filter(
    (q) => q.status === "paid_confirmed" && !q.allocation
  ).length;

  return (
    <AppShell
      role={session.role}
      userName={session.name}
      pendingCount={needsQuoteCount + readyToAllocateCount}
    >
      <div className="space-y-6">
        {/* Deep Teal Command Banner */}
        <section className="rounded-[20px] bg-[#0E4A46] p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                {settings.activeSemesterName} · Kinshasha Avenue
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                Hostel Manager Desk
              </h1>
              <p className="text-sm text-white/80">
                {floorMap.rooms.length} Rooms · {totalBeds} Beds · {occupancyPercent}% occupied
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
                href="/manager/students"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Students</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Live RFQ & Occupancy KPI Grid */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Live Occupancy",
              value: `${occupiedBeds}/${totalBeds}`,
              sub: `${freeBeds} free · ${heldBeds} held`,
              href: "/manager/floor-map",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Needs Quote",
              value: String(needsQuoteCount),
              sub: "Awaiting fee & bank note",
              href: "/manager/quotes",
              tone: needsQuoteCount > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]",
            },
            {
              label: "Awaiting Bank",
              value: String(awaitingBankCount),
              sub: "Quoted, pending deposit",
              href: "/manager/quotes",
              tone: awaitingBankCount > 0 ? "text-[#8F5B0C]" : "text-[#0E4A46]",
            },
            {
              label: "Ready to Allocate",
              value: String(readyToAllocateCount),
              sub: "Paid — assign room & bed",
              href: "/manager/quotes",
              tone: readyToAllocateCount > 0 ? "text-[#2F7D4F]" : "text-[#0E4A46]",
            },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-[16px] border border-[#DFD6C5] bg-white p-4 sm:p-5 transition-[border-color,box-shadow] hover:border-[#0E4A46] hover:shadow-sm"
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
            { href: "/manager/students", title: "Students & Docs", desc: "Directory & KYC", icon: Users },
            { href: "/manager/maintenance", title: "Maintenance", desc: "Faults & cases", icon: Wrench },
            { href: "/manager/expenses", title: "Expenses", desc: "Costs & refunds", icon: FileText },
            { href: "/manager/announcements", title: "Announcements", desc: "Broadcast notice", icon: Bell },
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

        {/* Compact Queue Summary Linking to Dedicated /manager/quotes Page */}
        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-bold text-[#0E4A46]">
              Quote Requests &amp; Room Allocation ({quotes.length})
            </h2>
            <p className="text-sm text-[#4B5955]">
              {needsQuoteCount} awaiting quote · {awaitingBankCount} awaiting bank deposit · {readyToAllocateCount} ready for room assignment.
              {settings.autoSendQuote ? " Auto-quote is ON." : " Auto-quote is OFF."}
            </p>
          </div>
          <Link
            href="/manager/quotes"
            className="w-full sm:w-auto shrink-0 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 text-xs font-semibold text-white hover:bg-[#0A3835] transition-colors"
          >
            <span>Open Quotes &amp; Allocation</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Allocation Mode & Booking Period Controls */}
        <AllocationModeToggle initialMode={settings.allocationMode} />
        <BookingPeriodCard
          initialYear={settings.activeAcademicYear}
          initialLabel={settings.activeSemesterName}
        />
      </div>
    </AppShell>
  );
}
