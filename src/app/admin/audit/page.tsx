import { redirect } from "next/navigation";
import { Activity, Shield } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { getTelemetrySnapshot } from "@/lib/rate-limit";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

export default async function AdminAuditTelemetryPage() {
  const session = await getServerSession();
  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const telemetry = getTelemetrySnapshot();
  const logs = tewuEngine.auditLogs.slice(0, 80);

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Zero-Cost APM &amp; Immutable Audit
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46] flex items-center gap-2">
            <Activity className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>Audit Log &amp; Runtime Telemetry</span>
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Live memory footprint, rolling RPM, hottest API routes, and append-only system activity log.
          </p>
        </div>

        {/* APM Telemetry Cards */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-[11px] uppercase text-[#4B5955]">Rolling RPM</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#0E4A46] tabular-nums">
              {telemetry.rpm}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-[11px] uppercase text-[#4B5955]">Heap Used</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#0E4A46] tabular-nums">
              {telemetry.memoryMb.heapUsed} MB
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-[11px] uppercase text-[#4B5955]">RSS Memory</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#1B2321] tabular-nums">
              {telemetry.memoryMb.rss} MB
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-[11px] uppercase text-[#4B5955]">Audit Records</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#2F7D4F] tabular-nums">
              {tewuEngine.auditLogs.length}
            </p>
          </div>
        </div>

        {/* Append-Only Audit Trail */}
        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Append-Only Activity Trail ({logs.length})</span>
            </h2>
            <StatusChip label="Immutable (no UPDATE/DELETE)" tone="teal" icon="lock" />
          </div>

          <ul className="divide-y divide-[#F2ECE0]">
            {logs.map((log) => (
              <li
                key={log.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E4A46]">
                      {log.action}
                    </span>
                    <span className="text-xs font-semibold text-[#1B2321] capitalize">
                      {log.actorRole.replace("_", " ")}
                    </span>
                    <span className="font-mono text-[10px] text-[#4B5955]">{log.objectType}</span>
                  </div>
                  <p className="text-xs text-[#4B5955] leading-relaxed break-words">{log.summary}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[#4B5955] tabular-nums">
                  {formatAccraDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
