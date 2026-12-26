"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  ClipboardCheck,
  KeyRound,
  LogOut,
  ShieldAlert,
  UserCheck,
  Users,
  WifiOff,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface Visitor {
  id: string;
  visitorName: string;
  idType: string;
  idLast4: string;
  hostStudentName: string;
  roomNumber: string;
  timeIn: string;
  timeOut?: string;
}

interface Incident {
  id: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  location: string;
  description: string;
  status: "open" | "escalated" | "resolved";
  createdAt: string;
}

interface CheckInItem {
  allocationId: string;
  studentName: string;
  institutionName: string;
  roomNumber: string;
  bedNumber: string;
  floor: string;
}

interface OpsData {
  visitors: Visitor[];
  incidents: Incident[];
  checkInQueue: CheckInItem[];
  stats: {
    checkedInCount: number;
    pendingCheckIns: number;
    activeVisitors: number;
    inspectionsCount: number;
    openIncidents: number;
    openMaintenance: number;
  };
}

const OFFLINE_QUEUE_KEY = "tewu_porter_offline_queue_v1";

export default function PorterDeskOverviewPage() {
  const [data, setData] = useState<OpsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/v1/operations");
      if (!res.ok) throw new Error("Could not load front desk data.");
      const json = await res.json();
      setData(json.data);
    } catch {
      setError("Offline or unable to reach server. Queued actions will sync automatically.");
    } finally {
      setLoading(false);
    }
  }

  async function flushOfflineQueue() {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return;
      const queue = JSON.parse(raw) as Record<string, unknown>[];
      if (!queue.length) return;
      for (const item of queue) {
        await fetch("/api/v1/operations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item, syncedFromOffline: true }),
        });
      }
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
      setQueuedCount(0);
      await load();
    } catch {
      // Still offline
    }
  }

  useEffect(() => {
    void load();
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (raw) setQueuedCount((JSON.parse(raw) as unknown[]).length);
    } catch {
      // Ignore storage error
    }
    const onOnline = () => void flushOfflineQueue();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signOutVisitor(visitorId: string) {
    setBusyId(visitorId);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "visitor_checkout", visitorId }),
      });
      if (res.ok) await load();
    } finally {
      setBusyId(null);
    }
  }

  const activeVisitors = (data?.visitors ?? []).filter((v) => !v.timeOut);
  const openIncidents = (data?.incidents ?? []).filter((i) => i.status !== "resolved");

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        {/* Front Desk Command Banner */}
        <section className="rounded-[20px] bg-[#0E4A46] p-6 sm:p-7 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
                Kinshasha Avenue · 24/7 Porter Desk
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                Front Desk &amp; Floor Operations
              </h1>
              <p className="text-sm text-white/80">
                Manage key handovers, visitor sign-ins, room inspections, and floor security.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
              {queuedCount > 0 && (
                <button
                  type="button"
                  onClick={() => void flushOfflineQueue()}
                  className="col-span-2 sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#8F5B0C] px-4 text-xs font-semibold text-white"
                >
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sync {queuedCount} offline</span>
                </button>
              )}
              <Link
                href="/porter/visitors"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B34E28] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#963F1E] transition-colors"
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log Visitor</span>
              </Link>
              <Link
                href="/porter/check-in"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white/14 px-4 sm:px-5 text-xs font-semibold text-white hover:bg-white/22 transition-colors"
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Check-In Desk</span>
              </Link>
            </div>
          </div>
        </section>

        {error && (
          <div role="alert" className="rounded-[12px] border border-[#E6C590] bg-[#FBF1DF] px-4 py-3 text-xs text-[#6B4408]">
            {error}
          </div>
        )}

        {/* Live Shift Metrics */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            {
              label: "Active Residents",
              value: loading ? "—" : String(data?.stats.checkedInCount ?? 0),
              sub: `${data?.stats.pendingCheckIns ?? 0} awaiting keys`,
              href: "/porter/check-in",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Visitors On Site",
              value: loading ? "—" : String(data?.stats.activeVisitors ?? 0),
              sub: "Visiting 08:00–20:00",
              href: "/porter/visitors",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Inspections Logged",
              value: loading ? "—" : String(data?.stats.inspectionsCount ?? 0),
              sub: "79 rooms · 6 floors",
              href: "/porter/inspections",
              tone: "text-[#0E4A46]",
            },
            {
              label: "Open Alerts",
              value: loading
                ? "—"
                : String((data?.stats.openIncidents ?? 0) + (data?.stats.openMaintenance ?? 0)),
              sub: `${data?.stats.openIncidents ?? 0} incidents · ${data?.stats.openMaintenance ?? 0} faults`,
              href: "/porter/incidents",
              tone:
                (data?.stats.openIncidents ?? 0) > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]",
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
              <p className={`mt-2 font-heading text-2xl sm:text-3xl font-extrabold tabular-nums ${stat.tone}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-[#4B5955] flex items-center justify-between gap-1">
                <span className="truncate">{stat.sub}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </p>
            </Link>
          ))}
        </section>

        {/* Quick Desk Shortcuts */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { href: "/porter/check-in", title: "Key Handover", desc: "Check in & out", icon: UserCheck },
            { href: "/porter/inspections", title: "Room Check", desc: "6-point checklist", icon: ClipboardCheck },
            { href: "/porter/incidents", title: "Log Incident", desc: "Security & faults", icon: ShieldAlert },
            { href: "/porter/residents", title: "Residents", desc: "Contacts & rooms", icon: BedDouble },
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

        {/* Live Activity Columns */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Active Visitors On Premises */}
          <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                  Visitors Currently On Site
                </h2>
                <p className="text-xs text-[#4B5955]">Sign out visitors before 20:00 curfew.</p>
              </div>
              <Link
                href="/porter/visitors"
                className="text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
              >
                Full log →
              </Link>
            </div>

            {loading ? (
              <div className="h-24 animate-pulse rounded-[12px] bg-[#F2ECE0]" />
            ) : activeVisitors.length === 0 ? (
              <div className="rounded-[12px] bg-[#FAF6EF] p-5 text-center text-xs text-[#4B5955]">
                No visitors currently signed in on premises.
              </div>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {activeVisitors.slice(0, 5).map((v) => (
                  <li key={v.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1B2321] truncate">{v.visitorName}</p>
                      <p className="text-xs text-[#4B5955] truncate">
                        Host: {v.hostStudentName} (Rm {v.roomNumber}) · {v.idType} ••••{v.idLast4}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#4B5955] tabular-nums">
                        In: {formatAccraDateTime(v.timeIn)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => void signOutVisitor(v.id)}
                      className="w-full sm:w-auto shrink-0 inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46] disabled:opacity-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Pending Check-Ins & Open Incidents */}
          <div className="space-y-5">
            <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                  Awaiting Key Handover
                </h2>
                <Link
                  href="/porter/check-in"
                  className="text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
                >
                  Open desk →
                </Link>
              </div>
              {loading ? (
                <div className="h-16 animate-pulse rounded-[12px] bg-[#F2ECE0]" />
              ) : (data?.checkInQueue.length ?? 0) === 0 ? (
                <p className="rounded-[12px] bg-[#FAF6EF] p-4 text-xs text-[#4B5955]">
                  All confirmed residents have checked in.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {data!.checkInQueue.slice(0, 3).map((item) => (
                    <li key={item.allocationId} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B2321] truncate">{item.studentName}</p>
                        <p className="text-xs text-[#4B5955] truncate">
                          Room {item.roomNumber} · {item.bedNumber} · {item.floor}
                        </p>
                      </div>
                      <Link
                        href="/porter/check-in"
                        className="shrink-0 rounded-full bg-[#0E4A46] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Check in
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
                  <span>Open Incidents</span>
                </h2>
                <Link
                  href="/porter/incidents"
                  className="text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
                >
                  View all →
                </Link>
              </div>
              {loading ? (
                <div className="h-16 animate-pulse rounded-[12px] bg-[#F2ECE0]" />
              ) : openIncidents.length === 0 ? (
                <p className="rounded-[12px] bg-[#E6F3EB] p-4 text-xs font-medium text-[#1E5936]">
                  All clear — no open security or safety incidents.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {openIncidents.slice(0, 3).map((inc) => (
                    <li key={inc.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1B2321]">
                          {inc.category} · {inc.location}
                        </p>
                        <p className="mt-0.5 text-xs text-[#4B5955] line-clamp-2">{inc.description}</p>
                      </div>
                      <StatusChip
                        label={inc.severity}
                        tone={inc.severity === "high" || inc.severity === "critical" ? "brick" : "amber"}
                        icon="clock"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
