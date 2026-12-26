import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { CsvExportButton } from "@/components/owner/csv-export-button";
import { formatGhs } from "@/lib/format";

export default async function OwnerReportsPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "owner" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const summary = tewuEngine.getOwnerSummary();
  const approvedPayments = tewuEngine.payments.filter((p) => p.decision === "approved");
  const approvedRefundsPesewas = tewuEngine.refunds
    .filter((r) => r.status === "approved")
    .reduce((s, r) => s + r.amountPesewas, 0);

  const byMethod = new Map<string, { count: number; totalPesewas: number }>();
  for (const p of approvedPayments) {
    const key = `${p.method.toUpperCase()} (${p.channel})`;
    const cur = byMethod.get(key) ?? { count: 0, totalPesewas: 0 };
    cur.count += 1;
    cur.totalPesewas += p.amountPesewas;
    byMethod.set(key, cur);
  }

  const studentArrears = tewuEngine.invoices
    .map((inv) => {
      const bal = tewuEngine.getInvoiceBalance(inv.id);
      const stu = tewuEngine.students.find((s) => s.id === inv.studentId);
      const alloc = tewuEngine.allocations.find(
        (a) => a.studentId === inv.studentId && (a.status === "active" || a.status === "confirmed")
      );
      return {
        invoiceNo: inv.invoiceNo,
        studentName: stu?.fullName ?? "Student",
        institutionName: stu?.institutionName ?? "—",
        roomNumber: alloc?.roomNumber ?? "—",
        billedPesewas: bal.chargedPesewas,
        paidPesewas: bal.paidPesewas,
        balancePesewas: bal.balancePesewas,
      };
    })
    .sort((a, b) => b.balancePesewas - a.balancePesewas);

  const netAfterRefunds =
    summary.approvedRevenuePesewas - summary.approvedExpensesPesewas - approvedRefundsPesewas;

  const csvRows = studentArrears.map((row) => [
    row.invoiceNo,
    row.studentName,
    row.institutionName,
    row.roomNumber,
    (row.billedPesewas / 100).toFixed(2),
    (row.paidPesewas / 100).toFixed(2),
    (row.balancePesewas / 100).toFixed(2),
  ]);

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Financial Statements · {tewuEngine.settings.activeSemesterName}
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Executive P&amp;L &amp; Arrears Report
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Approved revenue, operating expenses, approved refunds, and student ledger balances.
            </p>
          </div>
          <CsvExportButton
            filename={`tewu-financial-ledger-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["Invoice No", "Student", "Institution", "Room", "Billed (GHS)", "Paid (GHS)", "Balance Due (GHS)"]}
            rows={csvRows}
          />
        </div>

        {/* P&L Summary Strip */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] uppercase text-[#4B5955]">Gross Approved Revenue</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#2F7D4F] tabular-nums truncate">
              {formatGhs(summary.approvedRevenuePesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] uppercase text-[#4B5955]">Approved Expenses</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#B34E28] tabular-nums truncate">
              {formatGhs(summary.approvedExpensesPesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 sm:p-5">
            <p className="text-[11px] uppercase text-[#4B5955]">Approved Refunds</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold text-[#8F5B0C] tabular-nums truncate">
              {formatGhs(approvedRefundsPesewas)}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#0E4A46] bg-[#0E4A46] p-4 sm:p-5 text-white">
            <p className="text-[11px] uppercase text-[#EBD2A4]">Net Operating Surplus</p>
            <p className="mt-1 font-heading text-lg sm:text-2xl font-extrabold tabular-nums truncate">
              {formatGhs(netAfterRefunds)}
            </p>
          </div>
        </div>

        {/* Revenue by Payment Channel */}
        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Approved Collections by Payment Channel
          </h2>
          {byMethod.size === 0 ? (
            <p className="text-xs text-[#4B5955]">No approved payments recorded yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from(byMethod.entries()).map(([channel, stats]) => (
                <div key={channel} className="rounded-[12px] bg-[#FAF6EF] p-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#1B2321]">{channel}</p>
                    <p className="text-[11px] text-[#4B5955]">{stats.count} approved payments</p>
                  </div>
                  <span className="font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                    {formatGhs(stats.totalPesewas)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Full Invoice & Arrears Ledger */}
        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Student Invoice &amp; Arrears Ledger
          </h2>

          {/* Mobile Stacked Cards */}
          <ul className="space-y-2.5 sm:hidden">
            {studentArrears.map((row) => (
              <li key={row.invoiceNo} className="rounded-[12px] border border-[#DFD6C5]/80 bg-[#FAF6EF] p-3.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-bold text-[#1B2321] truncate">{row.studentName}</p>
                    <p className="text-[11px] text-[#4B5955] truncate">
                      {row.invoiceNo} · Rm {row.roomNumber}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-heading text-sm font-extrabold tabular-nums ${
                      row.balancePesewas > 0 ? "text-[#A32D2D]" : "text-[#2F7D4F]"
                    }`}
                  >
                    {formatGhs(row.balancePesewas)}
                  </span>
                </div>
                <p className="text-[11px] text-[#4B5955] tabular-nums">
                  Billed {formatGhs(row.billedPesewas)} · Paid {formatGhs(row.paidPesewas)}
                </p>
              </li>
            ))}
          </ul>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#DFD6C5] text-xs uppercase text-[#4B5955]">
                <tr>
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 pr-3">Resident</th>
                  <th className="py-2 pr-3">Room</th>
                  <th className="py-2 pr-3 text-right">Billed</th>
                  <th className="py-2 pr-3 text-right">Paid</th>
                  <th className="py-2 text-right">Balance Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE0]">
                {studentArrears.map((row) => (
                  <tr key={row.invoiceNo}>
                    <td className="py-2.5 pr-3 font-mono text-xs">{row.invoiceNo}</td>
                    <td className="py-2.5 pr-3 font-semibold">{row.studentName}</td>
                    <td className="py-2.5 pr-3 text-xs">{row.roomNumber}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{formatGhs(row.billedPesewas)}</td>
                    <td className="py-2.5 pr-3 text-right text-[#2F7D4F] tabular-nums">{formatGhs(row.paidPesewas)}</td>
                    <td
                      className={`py-2.5 text-right font-heading font-bold tabular-nums ${
                        row.balancePesewas > 0 ? "text-[#A32D2D]" : "text-[#2F7D4F]"
                      }`}
                    >
                      {formatGhs(row.balancePesewas)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
