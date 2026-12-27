"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Loader2 } from "lucide-react";
import { updateBookingPeriodSchema } from "@/lib/domain/schemas";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";

export function BookingPeriodCard({
  initialYear,
  initialLabel,
}: {
  initialYear: string;
  initialLabel: string;
}) {
  const [form, setForm] = useState({
    activeAcademicYear: initialYear,
    activeSemesterName: initialLabel,
  });
  const [errors, setErrors] = useState<{ activeAcademicYear?: string; activeSemesterName?: string }>({});
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function validateField(key: "activeAcademicYear" | "activeSemesterName", next = form) {
    const parsed = updateBookingPeriodSchema.safeParse(next);
    const errs = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    setErrors((prev) => ({ ...prev, [key]: errs[key]?.[0] }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const parsed = updateBookingPeriodSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setErrors({
        activeAcademicYear: errs.activeAcademicYear?.[0],
        activeSemesterName: errs.activeSemesterName?.[0],
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/settings/booking-period", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          setErrors({
            activeAcademicYear: json.errors.activeAcademicYear?.[0],
            activeSemesterName: json.errors.activeSemesterName?.[0],
          });
        }
        setStatus({ type: "err", text: json.detail ?? "Could not update booking period." });
        return;
      }
      setErrors({});
      setStatus({ type: "ok", text: "Public booking period updated immediately." });
    } catch {
      setStatus({ type: "err", text: "Connection lost. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      noValidate
      className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-sm font-bold text-[#0E4A46] flex items-center gap-2">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>Public Booking Period Banner (UPSA Calendar)</span>
          </h2>
          <p className="text-xs text-[#4B5955]">
            Controls the active academic period displayed on the homepage and rooms page.
          </p>
        </div>
      </div>

      {status && (
        <div
          role={status.type === "err" ? "alert" : "status"}
          className={`rounded-[8px] border px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 ${
            status.type === "ok"
              ? "border-[#B9DFC8] bg-[#E6F3EB] text-[#1E5936]"
              : "border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323]"
          }`}
        >
          {status.type === "ok" && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
          <span>{status.text}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-12 items-start">
        <div className="sm:col-span-4">
          <label htmlFor="bp-year" className="block text-xs font-semibold text-[#1B2321] mb-1">
            Academic Year
          </label>
          <input
            id="bp-year"
            aria-invalid={Boolean(errors.activeAcademicYear)}
            aria-describedby={errors.activeAcademicYear ? "bp-year-err" : undefined}
            value={form.activeAcademicYear}
            onChange={(e) => {
              const next = { ...form, activeAcademicYear: e.target.value };
              setForm(next);
              if (errors.activeAcademicYear) validateField("activeAcademicYear", next);
            }}
            onBlur={() => validateField("activeAcademicYear")}
            placeholder="2027/2028"
            className={fieldInputClass(Boolean(errors.activeAcademicYear))}
          />
          <FieldError id="bp-year-err" message={errors.activeAcademicYear} />
        </div>

        <div className="sm:col-span-5">
          <label htmlFor="bp-label" className="block text-xs font-semibold text-[#1B2321] mb-1">
            Public Banner Label
          </label>
          <input
            id="bp-label"
            aria-invalid={Boolean(errors.activeSemesterName)}
            aria-describedby={errors.activeSemesterName ? "bp-label-err" : undefined}
            value={form.activeSemesterName}
            onChange={(e) => {
              const next = { ...form, activeSemesterName: e.target.value };
              setForm(next);
              if (errors.activeSemesterName) validateField("activeSemesterName", next);
            }}
            onBlur={() => validateField("activeSemesterName")}
            placeholder="2027/2028 · Sem 2 Open for Booking"
            className={fieldInputClass(Boolean(errors.activeSemesterName))}
          />
          <FieldError id="bp-label-err" message={errors.activeSemesterName} />
        </div>

        <div className="sm:col-span-3 sm:pt-5">
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Update Banner</span>
          </button>
        </div>
      </div>
    </form>
  );
}
