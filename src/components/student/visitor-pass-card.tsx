"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Loader2, Trash2, UserPlus } from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createVisitorPassSchema } from "@/lib/domain/schemas";
import type { VisitPurpose, VisitorPassRecord } from "@/lib/domain/types";

type PassForm = {
  visitorName: string;
  visitorPhone: string;
  visitPurpose: VisitPurpose;
  expectedDate: string;
};

export function VisitorPassCard() {
  const [passes, setPasses] = useState<VisitorPassRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof PassForm, string>>>({});
  const [form, setForm] = useState<PassForm>({
    visitorName: "",
    visitorPhone: "",
    visitPurpose: "Guest",
    expectedDate: new Date().toISOString().slice(0, 10),
  });

  async function load() {
    try {
      const res = await fetch("/api/v1/student/visitor-passes", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        setPasses(json.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = createVisitorPassSchema.safeParse(form);
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        visitorName: errs.visitorName?.[0],
        visitorPhone: errs.visitorPhone?.[0],
        visitPurpose: errs.visitPurpose?.[0],
        expectedDate: errs.expectedDate?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/student/visitor-passes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not generate visitor pass.");
        return;
      }
      setForm((prev) => ({ ...prev, visitorName: "", visitorPhone: "" }));
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelPass(id: string) {
    const res = await fetch(`/api/v1/student/visitor-passes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) await load();
  }

  function copyCode(pass: VisitorPassRecord) {
    void navigator.clipboard?.writeText(pass.passCode);
    setCopiedId(pass.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
            <span>Pre-Register a Visitor (Gate Pass)</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#4B5955]">
            Generate a 6-digit pass code for faster check-in at the Kinshasha Avenue desk (08:00–20:00).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-start">
        <div>
          <label htmlFor="vpName" className="block text-xs font-semibold mb-1">
            Visitor name
          </label>
          <input
            id="vpName"
            value={form.visitorName}
            onChange={(e) => {
              setForm((p) => ({ ...p, visitorName: e.target.value }));
              if (fieldErrors.visitorName) setFieldErrors((p) => ({ ...p, visitorName: undefined }));
            }}
            placeholder="e.g. Efua Asante"
            className={fieldInputClass(Boolean(fieldErrors.visitorName))}
          />
          <FieldError id="vpName-err" message={fieldErrors.visitorName} />
        </div>

        <div>
          <label htmlFor="vpPhone" className="block text-xs font-semibold mb-1">
            Visitor phone
          </label>
          <input
            id="vpPhone"
            type="tel"
            value={form.visitorPhone}
            onChange={(e) => {
              setForm((p) => ({ ...p, visitorPhone: e.target.value }));
              if (fieldErrors.visitorPhone) setFieldErrors((p) => ({ ...p, visitorPhone: undefined }));
            }}
            placeholder="0248881122"
            className={fieldInputClass(Boolean(fieldErrors.visitorPhone))}
          />
          <FieldError id="vpPhone-err" message={fieldErrors.visitorPhone} />
        </div>

        <div>
          <label htmlFor="vpPurpose" className="block text-xs font-semibold mb-1">
            Visit type
          </label>
          <select
            id="vpPurpose"
            value={form.visitPurpose}
            onChange={(e) => setForm((p) => ({ ...p, visitPurpose: e.target.value as VisitPurpose }))}
            className={fieldInputClass(false)}
          >
            <option value="Guest">Guest</option>
            <option value="Parent / Family">Parent / Family</option>
            <option value="Delivery (Lobby)">Delivery (Lobby)</option>
          </select>
        </div>

        <div>
          <label htmlFor="vpDate" className="block text-xs font-semibold mb-1">
            Expected date
          </label>
          <input
            id="vpDate"
            type="date"
            value={form.expectedDate}
            onChange={(e) => setForm((p) => ({ ...p, expectedDate: e.target.value }))}
            className={fieldInputClass(Boolean(fieldErrors.expectedDate))}
          />
          <FieldError id="vpDate-err" message={fieldErrors.expectedDate} />
        </div>

        <div className="sm:pt-5">
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Create Pass</span>
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#8B2323]">
          {error}
        </p>
      )}

      {/* Issued Passes */}
      {loading ? (
        <div className="h-14 animate-pulse rounded-[12px] bg-[#F2ECE0]" />
      ) : passes.length === 0 ? (
        <p className="rounded-[12px] bg-[#FAF6EF] p-4 text-xs text-[#4B5955]">
          No visitor passes created yet. Share a 6-digit pass code with your guest before they arrive.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {passes.map((pass) => (
            <div
              key={pass.id}
              className="rounded-[12px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold tracking-[0.14em] text-[#0E4A46]">
                    {pass.passCode}
                  </span>
                  <StatusChip
                    label={pass.status}
                    tone={pass.status === "active" ? "moss" : "neutral"}
                    icon={pass.status === "active" ? "check" : "clock"}
                  />
                </div>
                <p className="text-xs font-semibold text-[#1B2321] truncate">
                  {pass.visitorName} · {pass.visitPurpose}
                </p>
                <p className="text-[11px] text-[#4B5955]">
                  Expected: {pass.expectedDate} · {pass.visitorPhone}
                </p>
              </div>

              {pass.status === "active" && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Copy pass code"
                    onClick={() => copyCode(pass)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD6C5] bg-white text-[#0E4A46] hover:border-[#0E4A46]"
                  >
                    {copiedId === pass.id ? (
                      <Check className="h-3.5 w-3.5 text-[#2F7D4F]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel pass"
                    onClick={() => void cancelPass(pass.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8BDBD] bg-[#FBEAEA] text-[#8B2323] hover:bg-[#F5D6D6]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
