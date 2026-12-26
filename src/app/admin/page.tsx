import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { getTelemetrySnapshot } from "@/lib/rate-limit";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { formatAccraDateTime } from "@/lib/format";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || (session.role !== "super_admin" && session.role !== "owner")) {
    redirect("/login");
  }

  const telemetry = getTelemetrySnapshot();

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            System Administration, Audit Log &amp; Telemetry
          </h1>
          <p className="text-sm text-[#4B5955]">
            Append-only audit trail, Ghana Act 843 privacy requests, and zero-cost runtime health metrics.
          </p>
        </div>

        {/* Settings & APM Strip */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Bed Hold Window</p>
            <p className="mt-1 font-heading text-xl font-bold text-[#0E4A46] tabular-nums">
              {tewuEngine.settings.bedHoldHours} hours
            </p>
            <p className="text-xs text-[#4B5955]">
              Min check-in deposit: {tewuEngine.settings.minCheckinPercent}%
            </p>
          </div>
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Server Memory (RSS / Heap)</p>
            <p className="mt-1 font-heading text-xl font-bold text-[#0E4A46] tabular-nums">
              {telemetry.memoryMb.rss} MB / {telemetry.memoryMb.heapUsed} MB
            </p>
            <p className="text-xs text-[#4B5955]">Rolling RPM: {telemetry.rpm}</p>
          </div>
          <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-xs text-[#4B5955]">Registered Accounts</p>
            <p className="mt-1 font-heading text-xl font-bold text-[#0E4A46] tabular-nums">
              {tewuEngine.users.length} users
            </p>
            <p className="text-xs text-[#4B5955]">6 RBAC roles · Deny by default</p>
          </div>
        </div>

        {/* Role-Controlled Two-Way Booking Mode */}
        {session.role === "super_admin" && (
          <AllocationModeToggle initialMode={tewuEngine.settings.allocationMode} />
        )}

        {/* Append-Only Audit Log */}
        <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Append-Only Activity &amp; Audit Log
            </h2>
            <StatusChip label="Immutable (no UPDATE/DELETE)" tone="teal" icon="lock" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DFD6C5] text-[#4B5955] uppercase">
                <tr>
                  <th className="py-2 pr-3">Time (Accra)</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE0]">
                {tewuEngine.auditLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-[#4B5955] tabular-nums">
                      {formatAccraDateTime(log.createdAt)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium">{log.actorRole}</td>
                    <td className="py-2.5 pr-3 font-mono text-[#0E4A46]">{log.action}</td>
                    <td className="py-2.5 text-[#1B2321]">{log.summary}</td>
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
