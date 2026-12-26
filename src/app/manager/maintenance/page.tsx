"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, MessageSquareWarning, ShieldAlert, Wrench } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface MaintenanceTicket {
  id: string;
  roomNumber: string;
  reporterName: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  createdAt: string;
}

interface StudentComplaint {
  id: string;
  studentName: string;
  roomNumber: string;
  subject: string;
  description: string;
  status: "open" | "in_review" | "resolved";
  createdAt: string;
}

interface SecurityIncident {
  id: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  location: string;
  description: string;
  actionTaken: string;
  status: "open" | "escalated" | "resolved";
  reporterName: string;
  createdAt: string;
}

export default function ManagerMaintenancePage() {
  const [tab, setTab] = useState<"tickets" | "complaints" | "incidents">("tickets");
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [complaints, setComplaints] = useState<StudentComplaint[]>([]);
  const [incidents, setIncidents] = useState<SecurityIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/v1/manager/maintenance", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        setTickets(json.data.tickets ?? []);
        setComplaints(json.data.complaints ?? []);
        setIncidents(json.data.incidents ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(payload: Record<string, unknown>, id: string, label: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/manager/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFeedback(label);
        await load();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell role="manager" userName="Kwesi Boateng">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Facilities &amp; Welfare Desk
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Maintenance, Complaints &amp; Incidents
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Dispatch repairs, resolve private student complaints, and review escalated Porter incidents.
            </p>
          </div>

          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
            <div
              role="tablist"
              aria-label="Case categories"
              className="inline-flex items-center gap-1 rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1 whitespace-nowrap"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "tickets"}
                onClick={() => setTab("tickets")}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  tab === "tickets" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                }`}
              >
                Faults ({tickets.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "complaints"}
                onClick={() => setTab("complaints")}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  tab === "complaints" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                }`}
              >
                Complaints ({complaints.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "incidents"}
                onClick={() => setTab("incidents")}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  tab === "incidents" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                }`}
              >
                Incidents ({incidents.length})
              </button>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[12px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-3 text-xs font-medium text-[#1E5936]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            <div className="h-28 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-28 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          </div>
        ) : tab === "tickets" ? (
          tickets.length === 0 ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
              No maintenance tickets reported yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {tickets.map((t) => (
                <article
                  key={t.id}
                  className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
                      <h2 className="font-heading text-sm font-bold text-[#1B2321]">
                        Room {t.roomNumber} · {t.category}
                      </h2>
                    </div>
                    <StatusChip
                      label={`${t.priority} · ${t.status.replace("_", " ")}`}
                      tone={
                        t.status === "resolved" || t.status === "closed"
                          ? "moss"
                          : t.priority === "urgent" || t.priority === "high"
                          ? "brick"
                          : "amber"
                      }
                      icon={t.status === "resolved" ? "check" : "clock"}
                    />
                  </div>
                  <p className="text-xs text-[#1B2321] leading-relaxed">{t.description}</p>
                  <p className="text-[11px] text-[#4B5955] tabular-nums">
                    Reported by {t.reporterName} · {formatAccraDateTime(t.createdAt)}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.status === "open" && (
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() =>
                          void updateStatus(
                            { kind: "maintenance", ticketId: t.id, status: "in_progress" },
                            t.id,
                            `Room ${t.roomNumber} ticket moved to In Progress.`
                          )
                        }
                        className="flex-1 sm:flex-initial min-h-[38px] rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-4 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
                      >
                        Start Repair
                      </button>
                    )}
                    {t.status !== "resolved" && t.status !== "closed" && (
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() =>
                          void updateStatus(
                            { kind: "maintenance", ticketId: t.id, status: "resolved" },
                            t.id,
                            `Room ${t.roomNumber} fault marked Resolved.`
                          )
                        }
                        className="flex-1 sm:flex-initial min-h-[38px] rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835]"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : tab === "complaints" ? (
          complaints.length === 0 ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-2">
              <MessageSquareWarning className="mx-auto h-7 w-7 text-[#0E4A46]" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">No open complaints</p>
              <p className="text-xs text-[#4B5955]">
                Confidential student complaints submitted from the resident portal appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {complaints.map((c) => (
                <article
                  key={c.id}
                  className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-heading text-sm font-bold text-[#1B2321]">{c.subject}</h2>
                      <p className="text-xs text-[#4B5955]">
                        {c.studentName} (Rm {c.roomNumber})
                      </p>
                    </div>
                    <StatusChip
                      label={c.status.replace("_", " ")}
                      tone={c.status === "resolved" ? "moss" : "amber"}
                      icon={c.status === "resolved" ? "check" : "clock"}
                    />
                  </div>
                  <p className="text-xs text-[#1B2321] leading-relaxed">{c.description}</p>
                  <p className="text-[11px] text-[#4B5955] tabular-nums">
                    Submitted {formatAccraDateTime(c.createdAt)}
                  </p>
                  {c.status !== "resolved" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.status === "open" && (
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() =>
                            void updateStatus(
                              { kind: "complaint", complaintId: c.id, status: "in_review" },
                              c.id,
                              "Complaint marked In Review."
                            )
                          }
                          className="flex-1 sm:flex-initial min-h-[38px] rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-4 text-xs font-semibold text-[#0E4A46]"
                        >
                          Begin Review
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() =>
                          void updateStatus(
                            { kind: "complaint", complaintId: c.id, status: "resolved" },
                            c.id,
                            "Complaint marked Resolved."
                          )
                        }
                        className="flex-1 sm:flex-initial min-h-[38px] rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white"
                      >
                        Resolve Case
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : incidents.length === 0 ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
            No security incidents logged by the Porter desk.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {incidents.map((inc) => (
              <article
                key={inc.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
                    <h2 className="font-heading text-sm font-bold text-[#1B2321]">
                      {inc.category} · {inc.location}
                    </h2>
                  </div>
                  <StatusChip
                    label={`${inc.severity} · ${inc.status}`}
                    tone={
                      inc.status === "resolved"
                        ? "moss"
                        : inc.severity === "high" || inc.severity === "critical"
                        ? "brick"
                        : "amber"
                    }
                    icon={inc.status === "resolved" ? "check" : "clock"}
                  />
                </div>
                <p className="text-xs text-[#1B2321]">{inc.description}</p>
                <p className="text-xs text-[#4B5955]">
                  <strong>Porter action:</strong> {inc.actionTaken}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#4B5955] tabular-nums">
                    {inc.reporterName} · {formatAccraDateTime(inc.createdAt)}
                  </span>
                  {inc.status !== "resolved" && (
                    <button
                      type="button"
                      disabled={busyId === inc.id}
                      onClick={() =>
                        void updateStatus(
                          { kind: "incident", incidentId: inc.id, status: "resolved" },
                          inc.id,
                          "Security incident closed."
                        )
                      }
                      className="w-full sm:w-auto min-h-[38px] rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white"
                    >
                      Close Incident
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
