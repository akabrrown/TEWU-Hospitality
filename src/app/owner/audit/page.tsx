import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { formatAccraDateTime } from "@/lib/format";

export default async function OwnerAuditTrailPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "owner" && session.role !== "super_admin")) {
    redirect("/login");
  }

  const logs = tewuEngine.auditLogs.slice(0, 60);

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Governance · Append-Only Ledger
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46] flex items-center gap-2">
            <Shield className="h-6 w-6 text-[#0E4A46] shrink-0" aria-hidden="true" />
            <span>Executive Audit Trail</span>
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Immutable record of payment decisions, expense approvals, refund sign-offs, rate updates, and room allocations.
          </p>
        </div>

        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Recent Activity ({logs.length} entries)
            </h2>
            <span className="rounded-full bg-[#E6F3EB] px-3 py-1 text-[11px] font-semibold text-[#1E5936]">
              Tamper-Protected
            </span>
          </div>

          {logs.length === 0 ? (
            <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
              No audit events logged yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#F2ECE0]">
              {logs.map((log) => (
                <li key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E4A46]">
                        {log.action}
                      </span>
                      <span className="text-xs font-semibold text-[#1B2321] capitalize">
                        {log.actorRole.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B5955] leading-relaxed">{log.summary}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#4B5955] tabular-nums">
                    {formatAccraDateTime(log.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
