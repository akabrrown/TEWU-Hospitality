"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert, Wrench } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createIncidentSchema, createMaintenanceSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime } from "@/lib/format";

interface Incident {
  id: string;
  category: "Security" | "Curfew / Visitor" | "Noise / Conduct" | "Safety / Health" | "Property Damage" | "Other";
  severity: "low" | "medium" | "high" | "critical";
  location: string;
  description: string;
  actionTaken: string;
  status: "open" | "escalated" | "resolved";
  reporterName: string;
  createdAt: string;
}

interface MaintenanceTicket {
  id: string;
  roomNumber: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  description: string;
  status: string;
  reporterName: string;
  createdAt: string;
}

type IncidentForm = {
  category: Incident["category"];
  severity: Incident["severity"];
  location: string;
  description: string;
  actionTaken: string;
};

type MaintenanceForm = {
  roomNumber: string;
  category: "Plumbing" | "Electrical" | "Furniture" | "Air Conditioning" | "Security" | "Other";
  priority: "low" | "medium" | "high" | "urgent";
  description: string;
};

export default function PorterIncidentsPage() {
  const [tab, setTab] = useState<"incidents" | "maintenance">("incidents");
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [incForm, setIncForm] = useState<IncidentForm>({
    category: "Security",
    severity: "medium",
    location: "",
    description: "",
    actionTaken: "",
  });
  const [incErrors, setIncErrors] = useState<Partial<Record<keyof IncidentForm, string>>>({});

  const [mntForm, setMntForm] = useState<MaintenanceForm>({
    roomNumber: "034",
    category: "Electrical",
    priority: "medium",
    description: "",
  });
  const [mntErrors, setMntErrors] = useState<Partial<Record<keyof MaintenanceForm, string>>>({});

  async function load() {
    try {
      const [opsRes, mntRes] = await Promise.all([
        fetch("/api/v1/operations"),
        fetch("/api/v1/maintenance"),
      ]);
      if (opsRes.ok) {
        const json = await opsRes.json();
        setIncidents(json.data.incidents ?? []);
      }
      if (mntRes.ok) {
        const json = await mntRes.json();
        setTickets(json.data ?? []);
      }
    } catch {
      // Offline mode
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submitIncident(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = createIncidentSchema.safeParse(incForm);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setIncErrors({
        location: errs.location?.[0],
        description: errs.description?.[0],
        actionTaken: errs.actionTaken?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "incident", ...parsed.data }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not log incident.");
        return;
      }
      setFeedback("Incident logged to front desk security register.");
      setIncForm({
        category: "Security",
        severity: "medium",
        location: "",
        description: "",
        actionTaken: "",
      });
      setIncErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function updateIncidentStatus(incidentId: string, status: Incident["status"]) {
    setBusyId(incidentId);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "incident_status", incidentId, status }),
      });
      if (res.ok) await load();
    } finally {
      setBusyId(null);
    }
  }

  async function submitMaintenance(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = createMaintenanceSchema.safeParse(mntForm);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setMntErrors({
        roomNumber: errs.roomNumber?.[0],
        description: errs.description?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not report maintenance fault.");
        return;
      }
      setFeedback(`Maintenance ticket opened for Room ${parsed.data.roomNumber}.`);
      setMntForm((prev) => ({ ...prev, description: "" }));
      setMntErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Floor Safety &amp; Facilities
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Incidents &amp; Maintenance Faults
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Log security or conduct events and report building faults discovered on patrol.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Alerts view"
            className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "incidents"}
              onClick={() => {
                setTab("incidents");
                setFeedback(null);
                setError(null);
              }}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "incidents" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Incidents ({incidents.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "maintenance"}
              onClick={() => {
                setTab("maintenance");
                setFeedback(null);
                setError(null);
              }}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "maintenance" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Faults ({tickets.length})
            </button>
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

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
          >
            {error}
          </div>
        )}

        {tab === "incidents" ? (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={submitIncident}
              noValidate
              className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
                <span>Log Security / Conduct Incident</span>
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="incCat" className="block text-xs font-semibold mb-1">
                    Category
                  </label>
                  <select
                    id="incCat"
                    value={incForm.category}
                    onChange={(e) =>
                      setIncForm((p) => ({ ...p, category: e.target.value as IncidentForm["category"] }))
                    }
                    className={fieldInputClass(false)}
                  >
                    <option value="Security">Security</option>
                    <option value="Curfew / Visitor">Curfew / Visitor</option>
                    <option value="Noise / Conduct">Noise / Conduct</option>
                    <option value="Safety / Health">Safety / Health</option>
                    <option value="Property Damage">Property Damage</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="incSev" className="block text-xs font-semibold mb-1">
                    Severity
                  </label>
                  <select
                    id="incSev"
                    value={incForm.severity}
                    onChange={(e) =>
                      setIncForm((p) => ({ ...p, severity: e.target.value as IncidentForm["severity"] }))
                    }
                    className={fieldInputClass(false)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High (auto-escalate)</option>
                    <option value="critical">Critical (auto-escalate)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="incLoc" className="block text-xs font-semibold mb-1">
                  Location / Room
                </label>
                <input
                  id="incLoc"
                  value={incForm.location}
                  onChange={(e) => {
                    setIncForm((p) => ({ ...p, location: e.target.value }));
                    if (incErrors.location) setIncErrors((p) => ({ ...p, location: undefined }));
                  }}
                  aria-invalid={Boolean(incErrors.location)}
                  aria-describedby={incErrors.location ? "incLoc-err" : undefined}
                  placeholder="e.g. 2nd Floor West Corridor or Room 021"
                  className={fieldInputClass(Boolean(incErrors.location))}
                />
                <FieldError id="incLoc-err" message={incErrors.location} />
              </div>

              <div>
                <label htmlFor="incDesc" className="block text-xs font-semibold mb-1">
                  What happened
                </label>
                <textarea
                  id="incDesc"
                  rows={3}
                  value={incForm.description}
                  onChange={(e) => {
                    setIncForm((p) => ({ ...p, description: e.target.value }));
                    if (incErrors.description) setIncErrors((p) => ({ ...p, description: undefined }));
                  }}
                  aria-invalid={Boolean(incErrors.description)}
                  aria-describedby={incErrors.description ? "incDesc-err" : undefined}
                  placeholder="Record clear, factual details..."
                  className={`${fieldInputClass(Boolean(incErrors.description))} py-2.5`}
                />
                <FieldError id="incDesc-err" message={incErrors.description} />
              </div>

              <div>
                <label htmlFor="incAct" className="block text-xs font-semibold mb-1">
                  Immediate action taken
                </label>
                <input
                  id="incAct"
                  value={incForm.actionTaken}
                  onChange={(e) => {
                    setIncForm((p) => ({ ...p, actionTaken: e.target.value }));
                    if (incErrors.actionTaken) setIncErrors((p) => ({ ...p, actionTaken: undefined }));
                  }}
                  aria-invalid={Boolean(incErrors.actionTaken)}
                  aria-describedby={incErrors.actionTaken ? "incAct-err" : undefined}
                  placeholder="e.g. Notified Hostel Manager and secured door"
                  className={fieldInputClass(Boolean(incErrors.actionTaken))}
                />
                <FieldError id="incAct-err" message={incErrors.actionTaken} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Log Incident</span>
              </button>
            </form>

            <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Security &amp; Patrol Log
              </h2>
              {incidents.length === 0 ? (
                <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                  No incidents logged.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {incidents.map((inc) => (
                    <li key={inc.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-bold text-[#1B2321]">
                          {inc.category} · {inc.location}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <StatusChip
                            label={inc.severity}
                            tone={
                              inc.severity === "critical" || inc.severity === "high"
                                ? "brick"
                                : inc.severity === "medium"
                                ? "amber"
                                : "neutral"
                            }
                            icon="clock"
                          />
                          <StatusChip
                            label={inc.status}
                            tone={inc.status === "resolved" ? "moss" : "amber"}
                            icon={inc.status === "resolved" ? "check" : "clock"}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-[#1B2321] leading-relaxed">{inc.description}</p>
                      <p className="text-xs text-[#4B5955]">
                        <span className="font-semibold">Action:</span> {inc.actionTaken}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-[#4B5955] tabular-nums">
                          {inc.reporterName} · {formatAccraDateTime(inc.createdAt)}
                        </span>
                        {inc.status !== "resolved" && (
                          <button
                            type="button"
                            disabled={busyId === inc.id}
                            onClick={() => void updateIncidentStatus(inc.id, "resolved")}
                            className="w-full sm:w-auto inline-flex min-h-[38px] sm:min-h-[34px] items-center justify-center rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={submitMaintenance}
              noValidate
              className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                <span>Report Building / Room Fault</span>
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="mRoom" className="block text-xs font-semibold mb-1">
                    Room / Area
                  </label>
                  <input
                    id="mRoom"
                    value={mntForm.roomNumber}
                    onChange={(e) => setMntForm((p) => ({ ...p, roomNumber: e.target.value }))}
                    className={fieldInputClass(Boolean(mntErrors.roomNumber))}
                    placeholder="e.g. 034 or 3F Corridor"
                  />
                  <FieldError id="mRoom-err" message={mntErrors.roomNumber} />
                </div>
                <div>
                  <label htmlFor="mPri" className="block text-xs font-semibold mb-1">
                    Priority
                  </label>
                  <select
                    id="mPri"
                    value={mntForm.priority}
                    onChange={(e) =>
                      setMntForm((p) => ({
                        ...p,
                        priority: e.target.value as MaintenanceForm["priority"],
                      }))
                    }
                    className={fieldInputClass(false)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="mCat" className="block text-xs font-semibold mb-1">
                  Fault category
                </label>
                <select
                  id="mCat"
                  value={mntForm.category}
                  onChange={(e) =>
                    setMntForm((p) => ({
                      ...p,
                      category: e.target.value as MaintenanceForm["category"],
                    }))
                  }
                  className={fieldInputClass(false)}
                >
                  <option value="Electrical">Electrical</option>
                  <option value="Plumbing">Plumbing</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Air Conditioning">Air Conditioning</option>
                  <option value="Security">Security</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="mDesc" className="block text-xs font-semibold mb-1">
                  Fault description
                </label>
                <textarea
                  id="mDesc"
                  rows={3}
                  value={mntForm.description}
                  onChange={(e) => {
                    setMntForm((p) => ({ ...p, description: e.target.value }));
                    if (mntErrors.description) setMntErrors((p) => ({ ...p, description: undefined }));
                  }}
                  aria-invalid={Boolean(mntErrors.description)}
                  aria-describedby={mntErrors.description ? "mDesc-err" : undefined}
                  placeholder="Describe the exact issue for the technician..."
                  className={`${fieldInputClass(Boolean(mntErrors.description))} py-2.5`}
                />
                <FieldError id="mDesc-err" message={mntErrors.description} />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Submit Maintenance Ticket</span>
              </button>
            </form>

            <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#0E4A46]">
                Active Maintenance Tickets
              </h2>
              {tickets.length === 0 ? (
                <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                  No maintenance tickets logged yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F2ECE0]">
                  {tickets.map((t) => (
                    <li key={t.id} className="py-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading text-sm font-bold text-[#1B2321]">
                          Room {t.roomNumber} · {t.category}
                        </p>
                        <StatusChip
                          label={`${t.priority} · ${t.status}`}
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
                      <p className="text-xs text-[#4B5955]">{t.description}</p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">
                        Reported by {t.reporterName} · {formatAccraDateTime(t.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
