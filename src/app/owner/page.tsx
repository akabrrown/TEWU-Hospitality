import { redirect } from "next/navigation";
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

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            Owner Executive Overview
          </h1>
          <p className="text-sm text-[#4B5955]">
            {tewuEngine.settings.activeSemesterName} · Derived from append-only financial ledger &amp; bed allocations.
          </p>
        </div>

        {/* Four Headline Numbers (TEWU-DES-03 §4.5) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-5">
            <p className="text-xs text-[#4B5955]">Occupancy</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#0E4A46] tabular-nums">
              {summary.occupancyPercent}%
            </p>
            <p className="text-xs text-[#4B5955] tabular-nums">
              {summary.occupiedBeds} occupied · {summary.heldBeds} held of {summary.totalBeds} beds
            </p>
          </div>

          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-5">
            <p className="text-xs text-[#4B5955]">Approved Revenue</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#2F7D4F] tabular-nums">
              {formatGhs(summary.approvedRevenuePesewas)}
            </p>
            <p className="text-xs text-[#4B5955]">
              Expenses: {formatGhs(summary.approvedExpensesPesewas)}
            </p>
          </div>

          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-5">
            <p className="text-xs text-[#4B5955]">Outstanding Arrears</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#A32D2D] tabular-nums">
              {formatGhs(summary.totalArrearsPesewas)}
            </p>
            <p className="text-xs text-[#4B5955]">Unpaid balances across open invoices</p>
          </div>

          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-5">
            <p className="text-xs text-[#4B5955]">Pending Payment Approvals</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#8F5B0C] tabular-nums">
              {summary.pendingPaymentsCount}
            </p>
            <p className="text-xs text-[#4B5955]">Awaiting manager verification</p>
          </div>
        </div>

        {/* Two Focused Charts/Breakdowns */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Occupancy by Room Category (79 Rooms · 150 Beds)
            </h2>
            <div className="space-y-3">
              {summary.categoryBreakdown.map((cat) => {
                const used = cat.occupiedBeds + cat.heldBeds;
                const pct = Math.round((used / cat.totalBeds) * 100);
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#1B2321]">{cat.name}</span>
                      <span className="text-[#4B5955] tabular-nums">
                        {cat.occupiedBeds} occ · {cat.heldBeds} held / {cat.totalBeds} beds ({formatGhs(cat.pricePesewas)})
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

          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Arrears by Partner Institution
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DFD6C5] text-xs uppercase text-[#4B5955]">
                <tr>
                  <th className="py-2">Institution</th>
                  <th className="py-2 text-right">Students</th>
                  <th className="py-2 text-right">Arrears</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE0]">
                {summary.arrearsByInstitution.map((row) => (
                  <tr key={row.institution}>
                    <td className="py-2.5 font-medium">{row.institution}</td>
                    <td className="py-2.5 text-right tabular-nums">{row.students}</td>
                    <td className="py-2.5 text-right font-semibold text-[#0E4A46] tabular-nums">
                      {formatGhs(row.arrearsPesewas)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
