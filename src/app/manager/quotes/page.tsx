import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowLeft, LayoutGrid, Users } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { svcGetSettings, svcListQuotes } from "@/lib/data/service";
import { AppShell } from "@/components/shell/app-shell";
import { QuoteAllocationConsole } from "@/components/manager/quote-allocation-console";

export const dynamic = "force-dynamic";

export default async function ManagerQuotesPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "manager" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const hdrs = await headers();
  const host = hdrs.get("host");

  const [settings, quotes] = await Promise.all([
    svcGetSettings(host),
    svcListQuotes(undefined, host),
  ]);

  const needsQuoteCount = quotes.filter((q) =>
    ["quote_requested", "submitted", "needs_info"].includes(q.status)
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href={session.role === "super_admin" ? "/admin" : "/manager"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{session.role === "super_admin" ? "Back to Admin Overview" : "Back to Manager Desk"}</span>
            </Link>
            <h1 className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Quote Requests &amp; Room Allocation
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              {settings.activeSemesterName} · Send official quotes, verify bank payments manually, and assign gender-matched rooms.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/manager/floor-map"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46] transition-colors"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Floor Map</span>
            </Link>
            <Link
              href="/manager/students"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46] transition-colors"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Students</span>
            </Link>
          </div>
        </div>

        <QuoteAllocationConsole
          initialQuotes={quotes}
          initialDefaultQuoteNote={settings.defaultQuoteNote}
          initialBankDetails={settings.quoteBankDetails}
          initialAutoSendQuote={settings.autoSendQuote}
        />
      </div>
    </AppShell>
  );
}
