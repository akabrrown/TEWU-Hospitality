"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, Settings } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { AllocationModeToggle } from "@/components/settings/allocation-mode-toggle";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { updateSystemSettingsSchema } from "@/lib/domain/schemas";
import type { AllocationMode, SystemSettings } from "@/lib/domain/types";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [allocationMode, setAllocationMode] = useState<AllocationMode>("student_picks");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  const [resetConfirm, setResetConfirm] = useState("");
  const [resetReason, setResetReason] = useState("");
  const [semesters, setSemesters] = useState<Array<{id:string;name:string;status:string;startsOn:string;endsOn:string;academicYear:string;bookingCount:number;allocationCount:number}>>([]);
  const [rolloverMsg, setRolloverMsg] = useState<string | null>(null);
  const [rolloverBusy, setRolloverBusy] = useState(false);
  const [rollover, setRollover] = useState({ academicYearLabel: "", semesterName: "", startsOn: "", endsOn: "", applicationOpensAt: "", applicationClosesAt: "" });
  useEffect(() => { void loadSemesters(); }, []);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    activeAcademicYear: "2027/2028",
    activeSemesterName: "2027/2028 · Sem 2 Open for Booking",
    bedHoldHours: "48",
    minCheckinPercent: "50",
    visitingHoursStart: "08:00",
    visitingHoursEnd: "20:00",
    allowMinorsWithGuardian: true,
    policyVersion: "v1.0",
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/admin/settings", { credentials: "same-origin" });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const s = json?.data as Partial<SystemSettings> | undefined;
          if (!s) return;
          setAllocationMode(s.allocationMode === "student_picks" ? "student_picks" : "manager_assigns");
          setForm({
            activeAcademicYear: s.activeAcademicYear ?? "2027/2028",
            activeSemesterName: s.activeSemesterName ?? "2027/2028 · Sem 2 Open for Booking",
            bedHoldHours: String(s.bedHoldHours ?? 48),
            minCheckinPercent: String(s.minCheckinPercent ?? 50),
            visitingHoursStart: s.visitingHoursStart ?? "08:00",
            visitingHoursEnd: s.visitingHoursEnd ?? "20:00",
            allowMinorsWithGuardian: Boolean(s.allowMinorsWithGuardian ?? true),
            policyVersion: s.policyVersion ?? "v1.0",
          });
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = updateSystemSettingsSchema.safeParse({
      ...form,
      bedHoldHours: Number(form.bedHoldHours),
      minCheckinPercent: Number(form.minCheckinPercent),
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        activeAcademicYear: errs.activeAcademicYear?.[0],
        activeSemesterName: errs.activeSemesterName?.[0],
        bedHoldHours: errs.bedHoldHours?.[0],
        minCheckinPercent: errs.minCheckinPercent?.[0],
        visitingHoursStart: errs.visitingHoursStart?.[0],
        visitingHoursEnd: errs.visitingHoursEnd?.[0],
        policyVersion: errs.policyVersion?.[0],
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not save system settings.");
        return;
      }
      setFeedback("System policies updated and logged to the immutable audit trail.");
      setFieldErrors({});
    } finally {
      setSaving(false);
    }
  }

  async function loadSemesters() {
    try {
      const res = await fetch("/api/v1/semesters");
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) setSemesters(json.data);
    } catch {}
  }

  async function handleRollover(e: React.FormEvent) {
    e.preventDefault();
    setRolloverMsg(null); setError(null);
    setRolloverBusy(true);
    try {
      const res = await fetch("/api/v1/semesters/rollover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rollover, closeCurrentBookings: true }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.detail ?? "Could not roll over semester."); return; }
      setRolloverMsg("Semester rollover complete. Previous semester was closed and its bookings were archived as completed. Past records remain visible.");
      setRollover({ academicYearLabel: "", semesterName: "", startsOn: "", endsOn: "", applicationOpensAt: "", applicationClosesAt: "" });
      await loadSemesters();
    } catch {
      setError("Network error while rolling over semester.");
    } finally {
      setRolloverBusy(false);
    }
  }

  async function handleResetBookings(e: React.FormEvent) {
    e.preventDefault();
    setResetMsg(null);
    setError(null);
    if (resetConfirm !== "RESET BOOKINGS") {
      setError("Type RESET BOOKINGS exactly to confirm.");
      return;
    }
    setResetBusy(true);
    try {
      const res = await fetch("/api/v1/admin/reset-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: resetConfirm, reason: resetReason }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not reset bookings.");
        return;
      }
      setResetMsg(`Reset complete. Allocations released: ${json.data.allocationsReleased}. Bookings cancelled: ${json.data.bookingsCancelled}.`);
      setResetConfirm("");
      setResetReason("");
    } catch {
      setError("Network error while resetting bookings.");
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <AppShell role="super_admin" userName="System Admin">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Global Configuration
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            System Policies &amp; Academic Term
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Configure active academic periods, bed hold duration, check-in deposit threshold, and visiting hours.
          </p>
        </div>

        {!loading && <AllocationModeToggle initialMode={allocationMode} />}

        <form
          onSubmit={handleSave}
          noValidate
          className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-5"
        >
          <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>Operational Rules &amp; Term Settings</span>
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

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
            <div>
              <label htmlFor="acYear" className="block text-xs font-semibold mb-1">
                Active academic year
              </label>
              <input
                id="acYear"
                value={form.activeAcademicYear}
                onChange={(e) => setForm((p) => ({ ...p, activeAcademicYear: e.target.value }))}
                className={fieldInputClass(Boolean(fieldErrors.activeAcademicYear))}
              />
              <FieldError id="acYear-err" message={fieldErrors.activeAcademicYear} />
            </div>
            <div>
              <label htmlFor="acSem" className="block text-xs font-semibold mb-1">
                Active semester label
              </label>
              <input
                id="acSem"
                value={form.activeSemesterName}
                onChange={(e) => setForm((p) => ({ ...p, activeSemesterName: e.target.value }))}
                className={fieldInputClass(Boolean(fieldErrors.activeSemesterName))}
              />
              <FieldError id="acSem-err" message={fieldErrors.activeSemesterName} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <div>
                <label htmlFor="holdH" className="block text-xs font-semibold mb-1">
                  Bed hold (hours)
                </label>
                <input
                  id="holdH"
                  type="number"
                  min={1}
                  max={168}
                  value={form.bedHoldHours}
                  onChange={(e) => setForm((p) => ({ ...p, bedHoldHours: e.target.value }))}
                  className={fieldInputClass(Boolean(fieldErrors.bedHoldHours))}
                />
                <FieldError id="holdH-err" message={fieldErrors.bedHoldHours} />
              </div>
              <div>
                <label htmlFor="minDep" className="block text-xs font-semibold mb-1">
                  Min deposit (%)
                </label>
                <input
                  id="minDep"
                  type="number"
                  min={10}
                  max={100}
                  value={form.minCheckinPercent}
                  onChange={(e) => setForm((p) => ({ ...p, minCheckinPercent: e.target.value }))}
                  className={fieldInputClass(Boolean(fieldErrors.minCheckinPercent))}
                />
                <FieldError id="minDep-err" message={fieldErrors.minCheckinPercent} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <div>
                <label htmlFor="visStart" className="block text-xs font-semibold mb-1">
                  Visiting start
                </label>
                <input
                  id="visStart"
                  type="time"
                  value={form.visitingHoursStart}
                  onChange={(e) => setForm((p) => ({ ...p, visitingHoursStart: e.target.value }))}
                  className={fieldInputClass(Boolean(fieldErrors.visitingHoursStart))}
                />
              </div>
              <div>
                <label htmlFor="visEnd" className="block text-xs font-semibold mb-1">
                  Curfew end
                </label>
                <input
                  id="visEnd"
                  type="time"
                  value={form.visitingHoursEnd}
                  onChange={(e) => setForm((p) => ({ ...p, visitingHoursEnd: e.target.value }))}
                  className={fieldInputClass(Boolean(fieldErrors.visitingHoursEnd))}
                />
              </div>
            </div>
            <div>
              <label htmlFor="polVer" className="block text-xs font-semibold mb-1">
                Active legal policy version
              </label>
              <input
                id="polVer"
                value={form.policyVersion}
                onChange={(e) => setForm((p) => ({ ...p, policyVersion: e.target.value }))}
                className={fieldInputClass(Boolean(fieldErrors.policyVersion))}
              />
              <FieldError id="polVer-err" message={fieldErrors.policyVersion} />
            </div>
            <label className="flex items-center gap-3 rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 py-3 text-xs font-semibold text-[#1B2321] cursor-pointer sm:self-end">
              <input
                type="checkbox"
                checked={form.allowMinorsWithGuardian}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allowMinorsWithGuardian: e.target.checked }))
                }
                className="h-4 w-4 accent-[#0E4A46]"
              />
              <span>Allow under-18 applicants with verified guardian consent</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            <span>Save System Policies</span>
          </button>
        </form>

        <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0E4A46]">Semester rollover (keeps history)</p>
            <h2 className="mt-1 font-heading text-lg font-bold text-[#1B2321]">Close semester & open next</h2>
            <p className="mt-1 text-xs text-[#4B5955]">Use this when a semester ends. It closes the current open semester, marks its active bookings/allocations as completed, and opens a new semester for new bookings. Past booking records remain stored and visible by semester.</p>
          </div>
          {rolloverMsg && <div role="status" className="rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-2.5 text-sm text-[#1E5936]">{rolloverMsg}</div>}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1B2321]">Semester history</p>
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead><tr className="text-left text-[#4B5955] border-b border-[#F2ECE0]"><th className="py-2 pr-3">Academic year</th><th className="py-2 pr-3">Semester</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Dates</th><th className="py-2 pr-3">Bookings</th></tr></thead>
                <tbody>
                  {semesters.map((s) => (
                    <tr key={s.id} className="border-b border-[#F8F4EE]">
                      <td className="py-2 pr-3">{s.academicYear}</td>
                      <td className="py-2 pr-3 font-medium text-[#1B2321]">{s.name}</td>
                      <td className="py-2 pr-3">{s.status}</td>
                      <td className="py-2 pr-3">{s.startsOn} → {s.endsOn}</td>
                      <td className="py-2 pr-3">{s.bookingCount} bookings / {s.allocationCount} allocations</td>
                    </tr>
                  ))}
                  {semesters.length === 0 && <tr><td className="py-2 text-[#4B5955]" colSpan={5}>No semester records loaded.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <form onSubmit={handleRollover} className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#1B2321]">Academic year<input value={rollover.academicYearLabel} onChange={(e)=>setRollover({...rollover, academicYearLabel:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" placeholder="2028/2029" required /></label>
            <label className="block text-xs font-semibold text-[#1B2321]">Semester name<input value={rollover.semesterName} onChange={(e)=>setRollover({...rollover, semesterName:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" placeholder="Semester 1" required /></label>
            <label className="block text-xs font-semibold text-[#1B2321]">Start date<input type="date" value={rollover.startsOn} onChange={(e)=>setRollover({...rollover, startsOn:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" required /></label>
            <label className="block text-xs font-semibold text-[#1B2321]">End date<input type="date" value={rollover.endsOn} onChange={(e)=>setRollover({...rollover, endsOn:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" required /></label>
            <label className="block text-xs font-semibold text-[#1B2321]">Application opens<input type="datetime-local" value={rollover.applicationOpensAt} onChange={(e)=>setRollover({...rollover, applicationOpensAt:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" required /></label>
            <label className="block text-xs font-semibold text-[#1B2321]">Application closes<input type="datetime-local" value={rollover.applicationClosesAt} onChange={(e)=>setRollover({...rollover, applicationClosesAt:e.target.value})} className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] px-3 text-sm" required /></label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={rolloverBusy} className="min-h-[44px] rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50">{rolloverBusy ? "Rolling over..." : "Close current semester & open new semester"}</button>
            </div>
          </form>
        </section>

        <form onSubmit={handleResetBookings} className="rounded-[14px] border border-[#E8BDBD] bg-[#FFF8F8] p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A32D2D]">Danger zone</p>
            <h2 className="mt-1 font-heading text-lg font-bold text-[#8B2323]">Reset semester bookings</h2>
            <p className="mt-1 text-xs text-[#6B4A4A]">
              Cancels active bookings/quotes and releases active allocations for the current semester. Use only for cleanup. It does NOT open a new semester. Historical booking rows remain in the database; for normal end-of-semester rollover use the Semester rollover section above.
            </p>
          </div>
          {resetMsg && (
            <div role="status" className="rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-4 py-2.5 text-sm text-[#1E5936]">
              {resetMsg}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#1B2321]">
              Reason
              <input
                value={resetReason}
                onChange={(e) => setResetReason(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-white px-3 text-sm"
                placeholder="Why are you resetting?"
              />
            </label>
            <label className="block text-xs font-semibold text-[#1B2321]">
              Type <span className="font-mono">RESET BOOKINGS</span>
              <input
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-white px-3 text-sm"
                placeholder="RESET BOOKINGS"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={resetBusy}
            className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#A32D2D] px-5 text-sm font-semibold text-white hover:bg-[#8B2323] disabled:opacity-50"
          >
            {resetBusy ? "Resetting..." : "Reset bookings for current semester"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
