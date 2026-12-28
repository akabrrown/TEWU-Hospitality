import Link from "next/link";
import Image from "next/image";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Megaphone,
  Phone,
  Shield,
  Shirt,
  Wrench,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { areWipStudentModulesEnabled, isLiveMode } from "@/lib/runtime/env";
import { svcGetSettings, svcGetStudentStay, svcListQuotes } from "@/lib/data/service";
import { tewuEngine } from "@/lib/domain/engine";
import { getCategoryBySlug, type RoomCategorySlug } from "@/lib/data/tewu-rooms";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { PushOptInCard } from "@/components/student/push-opt-in-card";
import { formatAccraDate, formatGhs } from "@/lib/format";

export const dynamic = "force-dynamic";

const ROOM_PHOTOS: Record<RoomCategorySlug, string> = {
  "2-in-1-standard": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard": "/images/rooms/room-1in1.jpg",
  "2-in-1-standard-kitchen": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard-kitchen": "/images/rooms/room-1in1.jpg",
  "2-in-1-big-kitchen": "/images/rooms/room-2in1-big.jpg",
};

const TERMINAL_QUOTE_STATUSES = new Set(["rejected", "cancelled", "lapsed", "completed"]);

function isActiveQuoteStatus(status: string): boolean {
  return !TERMINAL_QUOTE_STATUSES.has(status);
}

const RFQ_STEPS = ["Requested", "Quoted", "Paid", "Room Assigned"];

function quoteStageIndex(status?: string, hasAllocation?: boolean): number {
  if (hasAllocation || status === "allocated" || status === "active" || status === "completed") return 3;
  if (status === "paid_confirmed" || status === "confirmed") return 2;
  if (status === "quoted" || status === "approved") return 1;
  return 0;
}

export default async function StudentHomePage() {
  const session = await getServerSession();
  if (!session || session.role !== "student" || !session.studentId) redirect("/login");

  const hdrs = await headers();
  const host = hdrs.get("host");
  const showWip = areWipStudentModulesEnabled(host);
  const live = isLiveMode(host);

  const [settings, stay, quotes] = await Promise.all([
    svcGetSettings(host),
    svcGetStudentStay(session.studentId, host),
    svcListQuotes(session.studentId, host),
  ]);

  if (!stay) redirect("/login");

  const { student, allocation } = stay;
  const activeQuote = quotes.find((q) => isActiveQuoteStatus(q.status)) ?? null;

  const category = allocation
    ? getCategoryBySlug(allocation.categorySlug)
    : activeQuote
      ? getCategoryBySlug(activeQuote.categorySlug)
      : null;

  const heroPhoto = allocation
    ? ROOM_PHOTOS[allocation.categorySlug]
    : activeQuote
      ? ROOM_PHOTOS[activeQuote.categorySlug]
      : "/images/rooms/exterior-front-night.jpg";

  const firstName = student.fullName.split(" ")[0] ?? student.fullName;

  // Local-only extra indicators (laundry/maintenance) when not in live mode
  const latestLaundry = !live
    ? tewuEngine.laundryRequests.find((l) => l.studentId === student.id)
    : undefined;
  const openMaintenanceCount = !live
    ? tewuEngine.maintenanceRequests.filter(
        (m) => m.reportedBy === session.userId && m.status !== "closed"
      ).length
    : 0;
  const paymentsCount = !live
    ? tewuEngine.payments.filter((p) => p.studentId === student.id).length
    : 0;

  const stageIdx = quoteStageIndex(activeQuote?.status, Boolean(allocation));
  const feeDisplay = activeQuote?.quotedAmountPesewas ?? activeQuote?.priceSnapshotPesewas ?? 0;

  const quickActions = [
    {
      href: "/student/apply",
      title: activeQuote ? "My Quote" : "Request Quote",
      sub: activeQuote ? activeQuote.quoteNo : "Choose room type",
      icon: FileCheck2,
    },
    {
      href: "/student/room",
      title: "My Room",
      sub: allocation ? `Room ${allocation.roomNumber} · ${allocation.bedNumber}` : "Awaiting assignment",
      icon: BedDouble,
    },
    ...(showWip
      ? [
          {
            href: "/student/pay",
            title: "Pay & Receipts",
            sub: paymentsCount > 0 ? `${paymentsCount} recorded` : "Bank transfer / deposit",
            icon: CreditCard,
          },
          {
            href: "/student/laundry",
            title: "Laundry",
            sub: latestLaundry ? `${latestLaundry.status} · ${latestLaundry.itemCount} items` : "Request pickup",
            icon: Shirt,
          },
        ]
      : []),
    {
      href: "/student/maintenance",
      title: "Maintenance",
      sub: openMaintenanceCount > 0 ? `${openMaintenanceCount} open ticket` : "Report a fault",
      icon: Wrench,
    },
  ];

  return (
    <AppShell role="student" userName={student.fullName} showWipModules={showWip}>
      <div className="space-y-6">
        {/* Personal Greeting Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              {settings.activeSemesterName}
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
                <StatusChip label="Room assigned" tone="teal" icon="bed" />
              )}
              {allocation?.status === "held" && (
                <StatusChip label="Bed held" tone="amber" icon="clock" />
              )}
              {!allocation && activeQuote && (
                <StatusChip
                  label={activeQuote.status.replace(/_/g, " ")}
                  tone={activeQuote.status === "paid_confirmed" ? "teal" : "amber"}
                  icon="clock"
                />
              )}
              {!allocation && !activeQuote && (
                <StatusChip label="Quotes open" tone="moss" icon="bed" />
              )}
            </div>

            <div className="absolute inset-x-4 bottom-4 text-white">
              <p className="text-[11px] uppercase tracking-[0.14em] text-white/80">
                {category ? category.name : "Kinshasha Avenue · Accra"}
              </p>
              <p className="font-heading text-2xl font-bold leading-tight">
                {allocation
                  ? `Room ${allocation.roomNumber} · ${allocation.bedNumber}`
                  : activeQuote
                    ? `Quote ${activeQuote.quoteNo}`
                    : "Request a Room Quote"}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#4B5955]">
                  {activeQuote?.quotedAmountPesewas
                    ? "Official quoted fee"
                    : activeQuote
                      ? "Guide semester rate"
                      : "Semester rates from"}
                </p>
                <p className="font-heading text-3xl sm:text-4xl font-bold text-[#0E4A46] tabular-nums">
                  {feeDisplay > 0 ? formatGhs(feeDisplay) : "GH₵ 10,000"}
                </p>
                {activeQuote?.paymentReference &&
                  (activeQuote.paymentVerifiedAt ||
                    ["paid_confirmed", "allocated", "active"].includes(activeQuote.status)) && (
                    <p className="text-xs text-[#2F7D4F] font-medium">
                      Bank payment verified · Ref {activeQuote.paymentReference}
                    </p>
                  )}
                {activeQuote?.paymentReference &&
                  !activeQuote.paymentVerifiedAt &&
                  !["paid_confirmed", "allocated", "active"].includes(activeQuote.status) && (
                    <p className="text-xs text-[#8F5B0C] font-medium">
                      Payment reference submitted · Pending review ({activeQuote.paymentReference})
                    </p>
                  )}
              </div>

              <div className="flex flex-wrap gap-2">
                {!activeQuote ? (
                  <Link
                    href="/student/apply"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#B34E28] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors"
                  >
                    <span>Request a Quote</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : allocation ? (
                  <Link
                    href="/student/room"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0E4A46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                  >
                    <BedDouble className="h-4 w-4" aria-hidden="true" />
                    <span>View My Room</span>
                  </Link>
                ) : (
                  <Link
                    href="/student/apply"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0E4A46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
                  >
                    <span>Track Quote Status</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {activeQuote && (
              <div className="space-y-3 border-t border-[#F2ECE0] pt-4">
                <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {RFQ_STEPS.map((label, idx) => {
                    const done = idx <= stageIdx;
                    return (
                      <li key={label} className="space-y-1">
                        <div className={`h-1.5 rounded-full ${done ? "bg-[#0E4A46]" : "bg-[#E6DEC9]"}`} />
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
                {activeQuote.quoteNote && (
                  <p className="text-xs text-[#4B5955] leading-relaxed">
                    <strong className="text-[#1B2321]">Management note:</strong> {activeQuote.quoteNote}
                  </p>
                )}
              </div>
            )}

            {allocation && (
              <div className="flex items-center justify-between text-[11px] text-[#4B5955]">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatAccraDate(allocation.startsOn)} – {formatAccraDate(allocation.endsOn)}
                </span>
                <span>{allocation.floor} · UPSA Academic Calendar</span>
              </div>
            )}
          </div>
        </section>

        {/* Quick Actions Strip */}
        <section
          aria-label="Quick actions"
          className={`grid grid-cols-2 gap-3 ${quickActions.length >= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}
        >
          {quickActions.map((tile) => (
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
                <p className="text-xs text-[#4B5955] truncate">{tile.sub}</p>
              </div>
            </Link>
          ))}
        </section>

        {/* Bottom 2-Column Resident Hub */}
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Quote &amp; Room Assignment History
              </h2>
              <Link href="/student/apply" className="text-xs font-semibold text-[#0E4A46] hover:underline">
                Open Quote →
              </Link>
            </div>

            {quotes.length === 0 ? (
              <div className="rounded-[10px] bg-[#FAF6EF] p-5 text-sm text-[#4B5955] flex flex-wrap items-center justify-between gap-3">
                <span>No quote request submitted yet. Pick a room category to receive your official quote.</span>
                <Link
                  href="/student/apply"
                  className="shrink-0 rounded-full bg-[#B34E28] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Request Quote
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#F2ECE0]">
                {quotes.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-heading text-sm font-bold text-[#1B2321]">
                        {q.quoteNo} · {q.categoryName}
                      </p>
                      <p className="text-xs text-[#4B5955]">
                        {formatAccraDate(q.submittedAt)}
                        {q.allocation ? ` · Room ${q.allocation.roomNumber} (${q.allocation.bedNumber})` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(q.quotedAmountPesewas ?? q.priceSnapshotPesewas) > 0 && (
                        <span className="font-heading text-xs font-bold text-[#0E4A46] tabular-nums">
                          {formatGhs(q.quotedAmountPesewas ?? q.priceSnapshotPesewas)}
                        </span>
                      )}
                      <StatusChip
                        label={q.status.replace(/_/g, " ")}
                        tone={
                          q.status === "allocated" || q.status === "active" || q.status === "completed"
                            ? "moss"
                            : q.status === "rejected" || q.status === "cancelled" || q.status === "lapsed"
                              ? "brick"
                              : q.status === "paid_confirmed"
                                ? "teal"
                                : "amber"
                        }
                        icon={
                          q.allocation || q.status === "completed"
                            ? "check"
                            : q.status === "rejected" || q.status === "cancelled" || q.status === "lapsed"
                              ? "x"
                              : "clock"
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="lg:col-span-5 space-y-5">
            <PushOptInCard />

            <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <h2 className="font-heading text-base font-bold text-[#1B2321] flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                <span>Account Details</span>
              </h2>
              <p className="text-xs text-[#4B5955]">
                Keep your emergency contact and student number up to date for check-in day.
              </p>
              <Link href="/student/profile" className="inline-block text-xs font-semibold text-[#0E4A46] hover:underline">
                Manage profile &amp; privacy →
              </Link>
            </section>

            <section className="rounded-[14px] bg-[#0E4A46] p-5 text-white space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#EBD2A4]">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Need Help?</span>
              </p>
              <p className="font-heading text-sm font-bold">
                Client Service Desk
              </p>
              <p className="text-xs text-white/85 leading-relaxed">
                Transfer or deposit at any bank branch using your Quote # as reference. Call or WhatsApp us once payment clears.
              </p>
              <a
                href="tel:+233275599559"
                className="pt-1 inline-flex items-center gap-2 text-xs font-semibold text-[#EBD2A4] hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>+233 27 559 9559</span>
              </a>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
