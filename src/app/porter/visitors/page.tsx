"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  LogOut,
  Phone,
  Search,
  Tag,
  UserPlus,
  WifiOff,
} from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createVisitorSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime } from "@/lib/format";
import type { VisitPurpose } from "@/lib/domain/types";

interface Visitor {
  id: string;
  visitorName: string;
  visitorPhone?: string;
  visitPurpose: VisitPurpose;
  idType: string;
  idLast4: string;
  tagNumber?: string;
  tagReturned?: boolean;
  hostStudentId: string;
  hostStudentName: string;
  hostPhone?: string;
  hostConfirmed: boolean;
  passCode?: string;
  afterHoursReason?: string;
  roomNumber: string;
  timeIn: string;
  timeOut?: string;
}

interface ActivePass {
  id: string;
  passCode: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  visitorName: string;
  visitorPhone: string;
  visitPurpose: VisitPurpose;
  expectedDate: string;
}

interface ResidentOption {
  id: string;
  fullName: string;
  roomNumber: string;
  floor: string;
  phone: string;
}

type VisitorForm = {
  visitorName: string;
  visitorPhone: string;
  visitPurpose: VisitPurpose;
  idType: "Ghana Card" | "Student ID" | "Passport" | "Voter ID";
  idLast4: string;
  tagNumber: string;
  hostStudentId: string;
  hostConfirmed: boolean;
  passCode: string;
  afterHoursReason: string;
};

type VisitorErrors = Partial<Record<keyof VisitorForm, string>>;

const PURPOSES: VisitPurpose[] = [
  "Guest",
  "Parent / Family",
  "Delivery (Lobby)",
  "Contractor",
];

const OFFLINE_QUEUE_KEY = "tewu_porter_offline_queue_v1";

function isAfterVisitingHours(date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 20 || hour < 8;
}

export default function PorterVisitorsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [activePasses, setActivePasses] = useState<ActivePass[]>([]);
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [view, setView] = useState<"onsite" | "history">("onsite");
  const [listSearch, setListSearch] = useState("");
  const [hostQuery, setHostQuery] = useState("");
  const [passInput, setPassInput] = useState("");
  const [verifyingPass, setVerifyingPass] = useState(false);
  const [passNotice, setPassNotice] = useState<string | null>(null);

  const [form, setForm] = useState<VisitorForm>({
    visitorName: "",
    visitorPhone: "",
    visitPurpose: "Guest",
    idType: "Ghana Card",
    idLast4: "",
    tagNumber: "",
    hostStudentId: "",
    hostConfirmed: false,
    passCode: "",
    afterHoursReason: "",
  });
  const [fieldErrors, setFieldErrors] = useState<VisitorErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const afterHours = isAfterVisitingHours();

  async function load() {
    try {
      const res = await fetch("/api/v1/operations", { credentials: "same-origin" });
      if (!res.ok) return;
      const json = await res.json();
      setVisitors(json.data.visitors ?? []);
      setActivePasses(json.data.activePasses ?? []);
      const resList = (json.data.residents ?? []) as ResidentOption[];
      setResidents(resList);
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

  const selectedHost = useMemo(
    () => residents.find((r) => r.id === form.hostStudentId) ?? null,
    [residents, form.hostStudentId]
  );

  const matchingHosts = useMemo(() => {
    const q = hostQuery.trim().toLowerCase();
    if (!q) return residents.slice(0, 6);
    return residents
      .filter(
        (r) =>
          r.fullName.toLowerCase().includes(q) ||
          r.roomNumber.toLowerCase().includes(q) ||
          r.floor.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [residents, hostQuery]);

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

  function applyPass(pass: ActivePass) {
    setForm((prev) => ({
      ...prev,
      visitorName: pass.visitorName,
      visitorPhone: pass.visitorPhone,
      visitPurpose: pass.visitPurpose,
      hostStudentId: pass.studentId,
      hostConfirmed: true,
      passCode: pass.passCode,
    }));
    setHostQuery(`${pass.studentName} (Rm ${pass.roomNumber})`);
    setFieldErrors({});
    setPassNotice(
      `Pass ${pass.passCode} verified — pre-approved by ${pass.studentName} (Room ${pass.roomNumber}). Verify ID last 4 and assign a tag.`
    );
  }

  async function handleLookupPass() {
    setError(null);
    setPassNotice(null);
    const clean = passInput.replace(/\D/g, "");
    if (clean.length !== 6) {
      setError("Enter a 6-digit Visitor Pass code.");
      return;
    }
    setVerifyingPass(true);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "lookup_pass", passCode: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Visitor pass not found.");
        return;
      }
      applyPass(json.data as ActivePass);
      setPassInput("");
    } finally {
      setVerifyingPass(false);
    }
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
        visitorPhone: errs.visitorPhone?.[0],
        visitPurpose: errs.visitPurpose?.[0],
        idType: errs.idType?.[0],
        idLast4: errs.idLast4?.[0],
        tagNumber: errs.tagNumber?.[0],
        hostStudentId: errs.hostStudentId?.[0],
        hostConfirmed: errs.hostConfirmed?.[0],
      });
      return;
    }

    if (afterHours && form.afterHoursReason.trim().length < 4) {
      setFieldErrors((prev) => ({
        ...prev,
        afterHoursReason: "Visiting hours are 08:00–20:00. Record an after-hours authorization reason.",
      }));
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        kind: "visitor",
        ...parsed.data,
        afterHoursReason: afterHours ? form.afterHoursReason.trim() : undefined,
      };
      if (!navigator.onLine) {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        const queue = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
        queue.push(payload);
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        setQueuedCount(queue.length);
        setFeedback("Saved offline — will sync automatically once connection returns.");
        resetForm();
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

      setFeedback(
        `${parsed.data.visitorName} signed in${parsed.data.tagNumber ? ` · ${parsed.data.tagNumber.toUpperCase()}` : ""}.`
      );
      resetForm();
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setForm({
      visitorName: "",
      visitorPhone: "",
      visitPurpose: "Guest",
      idType: "Ghana Card",
      idLast4: "",
      tagNumber: "",
      hostStudentId: "",
      hostConfirmed: false,
      passCode: "",
      afterHoursReason: "",
    });
    setHostQuery("");
    setPassNotice(null);
    setFieldErrors({});
  }

  async function handleSignOut(visitor: Visitor) {
    setBusyId(visitor.id);
    try {
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "visitor_checkout",
          visitorId: visitor.id,
          tagReturned: Boolean(visitor.tagNumber),
        }),
      });
      if (res.ok) {
        setFeedback(
          `${visitor.visitorName} signed out${visitor.tagNumber ? ` · ${visitor.tagNumber} returned` : ""}.`
        );
        await load();
      }
    } finally {
      setBusyId(null);
    }
  }

  const onSite = visitors.filter((v) => !v.timeOut);
  const signedOut = visitors.filter((v) => Boolean(v.timeOut));
  const rawList = view === "onsite" ? onSite : signedOut;

  const list = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return rawList;
    return rawList.filter(
      (v) =>
        v.visitorName.toLowerCase().includes(q) ||
        v.hostStudentName.toLowerCase().includes(q) ||
        v.roomNumber.toLowerCase().includes(q) ||
        (v.tagNumber ?? "").toLowerCase().includes(q) ||
        (v.visitorPhone ?? "").toLowerCase().includes(q)
    );
  }, [rawList, listSearch]);

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Gate Security · Visiting Hours 08:00 – 20:00
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Visitor Register &amp; Pass Desk
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Verify pre-registered 6-digit passes or confirm walk-ins with the host. Act 843 compliant (last 4 ID chars only).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0E4A46] tabular-nums">
              <span>{onSite.length} on premises now</span>
            </span>
            {queuedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8F5B0C] px-3.5 py-1.5 text-xs font-semibold text-white">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{queuedCount} queued offline</span>
              </span>
            )}
          </div>
        </div>

        {/* Live Curfew Overstay Alert */}
        {afterHours && onSite.length > 0 && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[14px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3.5 text-xs text-[#8B2323]"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  Curfew Overstay Alert — {onSite.length} visitor{onSite.length > 1 ? "s" : ""} still signed in after 20:00
                </p>
                <p className="mt-0.5 text-[#8B2323]/90">
                  Contact the host resident below and escort visitors to sign out at the front desk.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Pass Verification + Sign-In Form */}
          <div className="lg:col-span-5 space-y-4">
            {/* Fast-Track 6-Digit Visitor Pass Lookup */}
            <div className="rounded-[16px] border border-[#DFD6C5] bg-[#0E4A46] p-4 sm:p-5 text-white space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#EBD2A4]" aria-hidden="true" />
                <h2 className="font-heading text-sm font-bold">
                  Fast-Track: Verify 6-Digit Visitor Pass
                </h2>
              </div>
              <div className="flex flex-col xs:flex-row sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code (482910)"
                  className="min-w-0 flex-1 min-h-[44px] rounded-full border border-white/25 bg-white/12 px-4 text-sm font-mono tracking-[0.16em] text-white placeholder:text-white/55 placeholder:tracking-normal placeholder:font-sans outline-none focus:border-[#EBD2A4]"
                />
                <button
                  type="button"
                  disabled={verifyingPass}
                  onClick={() => void handleLookupPass()}
                  className="shrink-0 min-h-[44px] rounded-full bg-[#B34E28] px-5 text-xs font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
                >
                  {verifyingPass ? "Checking…" : "Verify"}
                </button>
              </div>

              {activePasses.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#EBD2A4]/85">
                    Expected today ({activePasses.length}) — tap to load
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePasses.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyPass(p)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/22 transition-colors"
                      >
                        <span className="font-mono text-[#EBD2A4]">{p.passCode}</span>
                        <span>· {p.visitorName} (Rm {p.roomNumber})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Visitor Sign-In Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In Visitor</span>
                </h2>
                {form.passCode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F3EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E5936]">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Pass {form.passCode}
                  </span>
                )}
              </div>

              {passNotice && (
                <div
                  role="status"
                  className="rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-3.5 py-2.5 text-xs font-medium text-[#1E5936]"
                >
                  {passNotice}
                </div>
              )}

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

              {/* Visit Purpose Selector */}
              <div>
                <p className="block text-xs font-semibold text-[#1B2321] mb-1.5">Visit type</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PURPOSES.map((p) => {
                    const active = form.visitPurpose === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => update("visitPurpose", p)}
                        className={`min-h-[36px] rounded-[10px] border px-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                            : "border-[#DFD6C5] bg-[#FAF6EF] text-[#1B2321] hover:border-[#0E4A46]"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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
                  <label htmlFor="vPhone" className="block text-xs font-semibold text-[#1B2321] mb-1">
                    Visitor phone
                  </label>
                  <input
                    id="vPhone"
                    type="tel"
                    value={form.visitorPhone}
                    onChange={(e) => update("visitorPhone", e.target.value)}
                    onBlur={() => validateField("visitorPhone")}
                    aria-invalid={Boolean(fieldErrors.visitorPhone)}
                    aria-describedby={fieldErrors.visitorPhone ? "vPhone-err" : undefined}
                    placeholder="0241234567"
                    className={fieldInputClass(Boolean(fieldErrors.visitorPhone))}
                  />
                  <FieldError id="vPhone-err" message={fieldErrors.visitorPhone} />
                </div>
              </div>

              {/* Searchable Room / Resident Host Picker (Scales to 150+ Residents) */}
              <div className="space-y-2">
                <label htmlFor="vHostSearch" className="block text-xs font-semibold text-[#1B2321]">
                  Host resident (search by room # or name)
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#4B5955]"
                    aria-hidden="true"
                  />
                  <input
                    id="vHostSearch"
                    value={hostQuery}
                    onChange={(e) => setHostQuery(e.target.value)}
                    placeholder="Type room 034 or resident name…"
                    className={`${fieldInputClass(Boolean(fieldErrors.hostStudentId))} pl-9`}
                  />
                </div>
                <div className="max-h-36 overflow-y-auto rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF]/60 divide-y divide-[#DFD6C5]/60">
                  {matchingHosts.length === 0 ? (
                    <p className="p-2.5 text-xs text-[#4B5955]">No resident matches that search.</p>
                  ) : (
                    matchingHosts.map((r) => {
                      const picked = form.hostStudentId === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            update("hostStudentId", r.id);
                            setHostQuery(`${r.fullName} (Rm ${r.roomNumber})`);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            picked
                              ? "bg-[#0E4A46] text-white font-semibold"
                              : "hover:bg-white text-[#1B2321]"
                          }`}
                        >
                          <span className="truncate">{r.fullName}</span>
                          <span className={picked ? "text-[#EBD2A4]" : "text-[#4B5955]"}>
                            Rm {r.roomNumber}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <FieldError id="vHost-err" message={fieldErrors.hostStudentId} />

                {/* Selected Host Quick Call + Consent Confirmation */}
                {selectedHost && (
                  <div className="rounded-[12px] border border-[#DFD6C5] bg-[#FAF6EF] p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1B2321]">
                        Host: {selectedHost.fullName} (Rm {selectedHost.roomNumber})
                      </span>
                      <a
                        href={`tel:${selectedHost.phone}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white border border-[#DFD6C5] px-3 py-1 text-[11px] font-semibold text-[#0E4A46] hover:border-[#0E4A46]"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        <span>Call {selectedHost.phone}</span>
                      </a>
                    </div>
                    <label className="flex items-start gap-2.5 text-xs text-[#1B2321] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.hostConfirmed}
                        onChange={(e) => update("hostConfirmed", e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0E4A46]"
                      />
                      <span>
                        {form.passCode
                          ? `Host pre-approved via Visitor Pass ${form.passCode}`
                          : "Host resident confirmed and approved this visitor"}
                      </span>
                    </label>
                    <FieldError id="vConf-err" message={fieldErrors.hostConfirmed} />
                  </div>
                )}
              </div>

              {/* ID Verification + Physical Visitor Tag */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1">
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
                    Last 4 ID chars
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
                <div>
                  <label htmlFor="vTag" className="block text-xs font-semibold text-[#1B2321] mb-1">
                    Visitor Tag #
                  </label>
                  <input
                    id="vTag"
                    maxLength={12}
                    value={form.tagNumber}
                    onChange={(e) => update("tagNumber", e.target.value.toUpperCase())}
                    placeholder="TAG-05"
                    className={`${fieldInputClass(false)} font-mono uppercase`}
                  />
                </div>
              </div>

              {afterHours && (
                <div>
                  <label htmlFor="vAfter" className="block text-xs font-semibold text-[#8B2323] mb-1">
                    After-hours override reason (outside 08:00–20:00)
                  </label>
                  <input
                    id="vAfter"
                    value={form.afterHoursReason}
                    onChange={(e) => update("afterHoursReason", e.target.value)}
                    placeholder="e.g. Parent emergency drop-off approved by Manager"
                    className={fieldInputClass(Boolean(fieldErrors.afterHoursReason))}
                  />
                  <FieldError id="vAfter-err" message={fieldErrors.afterHoursReason} />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Check In Visitor</span>
              </button>
            </form>
          </div>

          {/* Right Column: Searchable On-Site & Signed-Out Register */}
          <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div
                role="tablist"
                aria-label="Visitor register filter"
                className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "onsite"}
                  onClick={() => setView("onsite")}
                  className={`min-h-[38px] sm:min-h-[36px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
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
                  className={`min-h-[38px] sm:min-h-[36px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                    view === "history" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                  }`}
                >
                  Signed Out ({signedOut.length})
                </button>
              </div>

              <div className="relative w-full sm:max-w-[240px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#4B5955]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder="Filter by Tag #, name, room…"
                  className="w-full min-h-[38px] rounded-full border border-[#DFD6C5] bg-[#FAF6EF] pl-9 pr-3 text-xs outline-none focus:border-[#0E4A46]"
                />
              </div>
            </div>

            {list.length === 0 ? (
              <div className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                {view === "onsite"
                  ? "No visitors currently on premises."
                  : "No signed-out visitors match your filter."}
              </div>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {list.map((v) => (
                  <li
                    key={v.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#1B2321]">{v.visitorName}</p>
                        {v.tagNumber && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E4A46]">
                            <Tag className="h-3 w-3" aria-hidden="true" />
                            {v.tagNumber}
                          </span>
                        )}
                        <StatusChip
                          label={v.timeOut ? "Signed out" : afterHours ? "Overstay" : v.visitPurpose}
                          tone={v.timeOut ? "neutral" : afterHours ? "brick" : "moss"}
                          icon={v.timeOut ? "check" : "clock"}
                        />
                      </div>
                      <p className="text-xs text-[#4B5955]">
                        Host: <span className="font-medium text-[#1B2321]">{v.hostStudentName}</span>{" "}
                        (Rm {v.roomNumber}) · {v.idType} ••••{v.idLast4}
                        {v.visitorPhone ? ` · ${v.visitorPhone}` : ""}
                      </p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums flex flex-wrap items-center gap-2">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>In: {formatAccraDateTime(v.timeIn)}</span>
                        {v.timeOut && <span>· Out: {formatAccraDateTime(v.timeOut)}</span>}
                        {v.passCode && (
                          <span className="text-[#0E4A46] font-medium">· Pass {v.passCode}</span>
                        )}
                      </p>
                    </div>

                    {!v.timeOut && (
                      <div className="flex w-full sm:w-auto shrink-0 items-center gap-2">
                        {v.hostPhone && (
                          <a
                            href={`tel:${v.hostPhone}`}
                            aria-label={`Call host ${v.hostStudentName}`}
                            className="flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[#DFD6C5] bg-white text-[#0E4A46] hover:border-[#0E4A46]"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() => void handleSignOut(v)}
                          className="flex-1 sm:flex-initial inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-xs font-semibold text-[#0E4A46] hover:border-[#0E4A46] disabled:opacity-50"
                        >
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{v.tagNumber ? "Return Tag & Sign Out" : "Sign Out"}</span>
                        </button>
                      </div>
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
