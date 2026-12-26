"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2, LogOut, UserPlus, WifiOff } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createVisitorSchema } from "@/lib/domain/schemas";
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

interface ResidentOption {
  id: string;
  fullName: string;
  roomNumber: string;
}

type VisitorForm = {
  visitorName: string;
  idType: "Ghana Card" | "Student ID" | "Passport" | "Voter ID";
  idLast4: string;
  hostStudentId: string;
};

type VisitorErrors = Partial<Record<keyof VisitorForm, string>>;

const OFFLINE_QUEUE_KEY = "tewu_porter_offline_queue_v1";

export default function PorterVisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [view, setView] = useState<"onsite" | "history">("onsite");
  const [form, setForm] = useState<VisitorForm>({
    visitorName: "",
    idType: "Ghana Card",
    idLast4: "",
    hostStudentId: "",
  });
  const [fieldErrors, setFieldErrors] = useState<VisitorErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/v1/operations");
      if (!res.ok) return;
      const json = await res.json();
      setVisitors(json.data.visitors ?? []);
      const resList = (json.data.residents ?? []) as ResidentOption[];
      setResidents(resList);
      setForm((prev) =>
        prev.hostStudentId || !resList[0] ? prev : { ...prev, hostStudentId: resList[0].id }
      );
    } catch {
      // Offline mode
    }
  }

  useEffect(() => {
    void load();
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (raw) setQueuedCount((JSON.parse(raw) as unknown[]).length);
    } catch {
      // Ignore
    }
  }, []);

  function validateField(key: keyof VisitorForm, next = form) {
    const parsed = createVisitorSchema.safeParse(next);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setFieldErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  function update<K extends keyof VisitorForm>(key: K, val: VisitorForm[K]) {
    const next = { ...form, [key]: val };
    setForm(next);
    if (fieldErrors[key]) validateField(key, next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const parsed = createVisitorSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        visitorName: errs.visitorName?.[0],
        idType: errs.idType?.[0],
        idLast4: errs.idLast4?.[0],
        hostStudentId: errs.hostStudentId?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = { kind: "visitor", ...parsed.data };
      if (!navigator.onLine) {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        const queue = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
        queue.push(payload);
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        setQueuedCount(queue.length);
        setFeedback("Saved offline — will sync automatically once connection returns.");
        setForm((prev) => ({ ...prev, visitorName: "", idLast4: "" }));
        return;
      }

      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const mapped: VisitorErrors = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v[0]) mapped[k as keyof VisitorForm] = v[0];
          }
          setFieldErrors(mapped);
        }
        setError(json.detail ?? "Check visitor details.");
        return;
      }

      setFeedback(`${parsed.data.visitorName} signed in successfully.`);
      setForm((prev) => ({ ...prev, visitorName: "", idLast4: "" }));
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut(visitorId: string) {
    setBusyId(visitorId);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "visitor_checkout", visitorId }),
      });
      if (res.ok) {
        setFeedback("Visitor signed out.");
        await load();
      }
    } finally {
      setBusyId(null);
    }
  }

  const onSite = visitors.filter((v) => !v.timeOut);
  const signedOut = visitors.filter((v) => Boolean(v.timeOut));
  const list = view === "onsite" ? onSite : signedOut;

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Security · Visiting Hours 08:00 – 20:00
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Visitor Register
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Record only the last 4 ID characters (Act 843 data minimization). Works offline.
            </p>
          </div>
          {queuedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8F5B0C] px-3.5 py-1.5 text-xs font-semibold text-white">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{queuedCount} queued offline</span>
            </span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Check-In Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Sign In Visitor</span>
            </h2>

            {feedback && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-3.5 py-2.5 text-xs font-medium text-[#1E5936]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-3.5 py-2.5 text-xs font-medium text-[#8B2323]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="vName" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Visitor full name
              </label>
              <input
                id="vName"
                value={form.visitorName}
                onChange={(e) => update("visitorName", e.target.value)}
                onBlur={() => validateField("visitorName")}
                aria-invalid={Boolean(fieldErrors.visitorName)}
                aria-describedby={fieldErrors.visitorName ? "vName-err" : undefined}
                placeholder="e.g. Kwaku Boateng"
                className={fieldInputClass(Boolean(fieldErrors.visitorName))}
              />
              <FieldError id="vName-err" message={fieldErrors.visitorName} />
            </div>

            <div>
              <label htmlFor="vHost" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Host resident
              </label>
              <select
                id="vHost"
                value={form.hostStudentId}
                onChange={(e) => update("hostStudentId", e.target.value)}
                onBlur={() => validateField("hostStudentId")}
                aria-invalid={Boolean(fieldErrors.hostStudentId)}
                aria-describedby={fieldErrors.hostStudentId ? "vHost-err" : undefined}
                className={fieldInputClass(Boolean(fieldErrors.hostStudentId))}
              >
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} (Rm {r.roomNumber})
                  </option>
                ))}
              </select>
              <FieldError id="vHost-err" message={fieldErrors.hostStudentId} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="vIdType" className="block text-xs font-semibold text-[#1B2321] mb-1">
                  ID type
                </label>
                <select
                  id="vIdType"
                  value={form.idType}
                  onChange={(e) =>
                    update("idType", e.target.value as VisitorForm["idType"])
                  }
                  className={fieldInputClass(false)}
                >
                  <option value="Ghana Card">Ghana Card</option>
                  <option value="Student ID">Student ID</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                </select>
              </div>
              <div>
                <label htmlFor="vLast4" className="block text-xs font-semibold text-[#1B2321] mb-1">
                  Last 4 ID chars only
                </label>
                <input
                  id="vLast4"
                  maxLength={4}
                  value={form.idLast4}
                  onChange={(e) => update("idLast4", e.target.value.toUpperCase())}
                  onBlur={() => validateField("idLast4")}
                  aria-invalid={Boolean(fieldErrors.idLast4)}
                  aria-describedby={fieldErrors.idLast4 ? "vLast4-err" : undefined}
                  placeholder="4829"
                  className={`${fieldInputClass(Boolean(fieldErrors.idLast4))} font-mono uppercase`}
                />
                <FieldError id="vLast4-err" message={fieldErrors.idLast4} />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Check In Visitor</span>
            </button>
          </form>

          {/* Active & Signed-Out List */}
          <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Visitor register filter"
                className="inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "onsite"}
                  onClick={() => setView("onsite")}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition-colors ${
                    view === "onsite" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                  }`}
                >
                  On Site ({onSite.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "history"}
                  onClick={() => setView("history")}
                  className={`min-h-[36px] rounded-full px-4 text-xs font-semibold transition-colors ${
                    view === "history" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                  }`}
                >
                  Signed Out ({signedOut.length})
                </button>
              </div>
            </div>

            {list.length === 0 ? (
              <div className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                {view === "onsite"
                  ? "No visitors currently on premises."
                  : "No signed-out visitors recorded yet."}
              </div>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {list.map((v) => (
                  <li key={v.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#1B2321] truncate">{v.visitorName}</p>
                        <StatusChip
                          label={v.timeOut ? "Signed out" : "On site"}
                          tone={v.timeOut ? "neutral" : "moss"}
                          icon={v.timeOut ? "check" : "clock"}
                        />
                      </div>
                      <p className="text-xs text-[#4B5955]">
                        Host: <span className="font-medium text-[#1B2321]">{v.hostStudentName}</span> (Rm{" "}
                        {v.roomNumber}) · {v.idType} ••••{v.idLast4}
                      </p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums flex items-center gap-2">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>In: {formatAccraDateTime(v.timeIn)}</span>
                        {v.timeOut && <span>· Out: {formatAccraDateTime(v.timeOut)}</span>}
                      </p>
                    </div>

                    {!v.timeOut && (
                      <button
                        type="button"
                        disabled={busyId === v.id}
                        onClick={() => void handleSignOut(v.id)}
                        className="shrink-0 self-start sm:self-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46] disabled:opacity-50"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
