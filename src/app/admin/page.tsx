import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowRight,
  FileText,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { getTelemetrySnapshot } from "@/lib/rate-limit";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { formatAccraDateTime } from "@/lib/format";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const telemetry = getTelemetrySnapshot();
  const openDsrs = tewuEngine.dataRequests.filter(
    (r) => r.status === "open" || r.status === "in_review"
  ).length;
  const activeUsers = tewuEngine.users.filter((u) => u.status === "active").length;

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        {/* Super Admin Command Banner */}
        <section className="rounded-[20px] bg-[#0E4A46] p-5 sm:p-7 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                System Governance · 6 RBAC Roles · Deny By Default
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                Super Admin Control Center
              </h1>
              <p className="text-sm text-white/80">
                Manage staff accounts, global hostel policies, Ghana Act 843 compliance, and runtime telemetry.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 w-full sm:w-auto">
              <Link
                href="/admin/users"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Users ({tewuEngine.users.length})</span>
              </Link>
              <Link
                href="/admin/settings"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white/14 px-4 sm:px-5 text-xs font-semibold text-white hover:bg-white/22 transition-colors"
              >
                <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Settings</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Live System KPIs */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Active Accounts",
              value: `${activeUsers}/${tewuEngine.users.length}`,
              sub: "6 RBAC roles",
              href: "/admin/users",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Open Act 843 DSRs",
              value: String(openDsrs),
              sub: `${tewuEngine.consents.length} consents logged`,
              href: "/admin/privacy",
              tone: openDsrs > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]",
            },
            {
              label: "Policy Window",
              value: `${tewuEngine.settings.bedHoldHours}h hold`,
              sub: `Min deposit: ${tewuEngine.settings.minCheckinPercent}%`,
              href: "/admin/settings",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Server Health",
              value: `${telemetry.memoryMb.heapUsed} MB`,
              sub: `RSS ${telemetry.memoryMb.rss} MB · ${telemetry.rpm} RPM`,
              href: "/admin/audit",
              tone: "text-[#2F7D4F]",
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

        {/* Admin Shortcuts */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { href: "/manager/quotes", title: "Quotes & Allocation", desc: "Review quotes & assign rooms", icon: FileText },
            { href: "/admin/users", title: "Users & RBAC", desc: "Provision & suspend", icon: Users },
            { href: "/admin/settings", title: "System Policy", desc: "Hold, hours & term", icon: Settings },
            { href: "/admin/privacy", title: "Act 843 Privacy", desc: "DSRs & consents", icon: Shield },
            { href: "/admin/audit", title: "Audit & APM", desc: "Logs & latency", icon: Activity },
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

        {/* Role-Controlled Two-Way Booking Mode */}
        <AllocationModeToggle initialMode={tewuEngine.settings.allocationMode} />

        {/* Recent Append-Only Audit Preview */}
        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Recent Immutable Audit Activity</span>
            </h2>
            <div className="flex items-center gap-2">
              <StatusChip label="Append-Only" tone="teal" icon="lock" />
              <Link
                href="/admin/audit"
                className="text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
              >
                Full log →
              </Link>
            </div>
          </div>

          <ul className="divide-y divide-[#F2ECE0]">
            {tewuEngine.auditLogs.slice(0, 8).map((log) => (
              <li
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E4A46]">
                      {log.action}
                    </span>
                    <span className="text-xs font-semibold text-[#1B2321] capitalize">
                      {log.actorRole.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5955]">{log.summary}</p>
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
