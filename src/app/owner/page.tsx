import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckSquare,
  CreditCard,
  Shield,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { formatGhs } from "@/lib/format";

export default async function OwnerDashboardPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "owner" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const summary = tewuEngine.getOwnerSummary();
  const pendingExpenses = tewuEngine.expenses.filter((e) => e.status === "pending").length;
  const pendingRefunds = tewuEngine.refunds.filter((r) => r.status === "pending").length;
  const pendingApprovals = pendingExpenses + pendingRefunds;

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        {/* Executive Command Banner */}
        <section className="rounded-[20px] bg-[#0E4A46] p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                {tewuEngine.settings.activeSemesterName} · Executive Oversight
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                Owner Financial &amp; Governance Desk
              </h1>
              <p className="text-sm text-white/80">
                Net Operating Surplus:{" "}
                <strong className="text-[#EBD2A4] tabular-nums">
                  {formatGhs(summary.netSurplusPesewas)}
                </strong>{" "}
                · Derived from append-only ledger.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 w-full sm:w-auto">
              <Link
                href="/owner/approvals"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Approvals ({pendingApprovals})</span>
              </Link>
              <Link
                href="/owner/reports"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white/14 px-4 sm:px-5 text-xs font-semibold text-white hover:bg-white/22 transition-colors"
              >
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>P&amp;L Reports</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Four Headline Numbers */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Occupancy",
              value: `${summary.occupancyPercent}%`,
              sub: `${summary.occupiedBeds} occ · ${summary.heldBeds} held / ${summary.totalBeds}`,
              href: "/manager/floor-map",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Approved Revenue",
              value: formatGhs(summary.approvedRevenuePesewas),
              sub: `Expenses: ${formatGhs(summary.approvedExpensesPesewas)}`,
              href: "/owner/reports",
              tone: "text-[#2F7D4F]",
            },
            {
              label: "Outstanding Arrears",
              value: formatGhs(summary.totalArrearsPesewas),
              sub: "Across open invoices",
              href: "/owner/reports",
              tone: "text-[#A32D2D]",
            },
            {
              label: "Pending Sign-Offs",
              value: String(pendingApprovals),
              sub: `${pendingExpenses} exp · ${pendingRefunds} refunds`,
              href: "/owner/approvals",
              tone: pendingApprovals > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]",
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

        {/* Executive Shortcuts */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { href: "/owner/approvals", title: "Sign-Off Queue", desc: "Expenses & refunds", icon: CheckSquare },
            { href: "/owner/rates", title: "Room Rates", desc: "5 categories · fees", icon: CreditCard },
            { href: "/owner/reports", title: "P&L & Exports", desc: "CSV accounting dump", icon: BarChart3 },
            { href: "/owner/audit", title: "Audit Trail", desc: "Immutable logbook", icon: Shield },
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

        {/* Occupancy & Partner Institution Arrears */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Occupancy by Room Category (79 Rooms · 150 Beds)
            </h2>
            <div className="space-y-3.5">
              {summary.categoryBreakdown.map((cat) => {
                const used = cat.occupiedBeds + cat.heldBeds;
                const pct = Math.round((used / cat.totalBeds) * 100);
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 text-xs">
                      <span className="font-semibold text-[#1B2321]">{cat.name}</span>
                      <span className="text-[11px] sm:text-xs text-[#4B5955] tabular-nums">
                        {cat.occupiedBeds} occ · {cat.heldBeds} held / {cat.totalBeds} ({formatGhs(tewuEngine.getCategoryPricePesewas(cat.slug))})
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#F2ECE0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0E4A46]"
                        style={{ width: `${Math.max(pct, used > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Arrears by Partner Institution
              </h2>
              <Link
                href="/owner/reports"
                className="text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
              >
                Full statement →
              </Link>
            </div>
            {/* Mobile Stacked Cards */}
            <ul className="space-y-2 sm:hidden">
              {summary.arrearsByInstitution.map((row) => (
                <li
                  key={row.institution}
                  className="rounded-[12px] bg-[#FAF6EF] p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1B2321]">{row.institution}</p>
                    <p className="text-[11px] text-[#4B5955] tabular-nums">{row.students} students</p>
                  </div>
                  <span className="font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                    {formatGhs(row.arrearsPesewas)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DFD6C5] text-xs uppercase text-[#4B5955]">
                  <tr>
                    <th className="py-2 pr-2">Institution</th>
                    <th className="py-2 px-2 text-right">Students</th>
                    <th className="py-2 pl-2 text-right">Arrears</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE0]">
                  {summary.arrearsByInstitution.map((row) => (
                    <tr key={row.institution}>
                      <td className="py-2.5 pr-2 font-medium">{row.institution}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{row.students}</td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-[#0E4A46] tabular-nums">
                        {formatGhs(row.arrearsPesewas)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
