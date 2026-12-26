"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, CheckCircle2, Loader2, SlidersHorizontal } from "lucide-react";
import type { AllocationMode } from "@/lib/domain/types";

export function AllocationModeToggle({
  initialMode,
}: {
  initialMode: AllocationMode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AllocationMode>(initialMode);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function selectMode(nextMode: AllocationMode) {
    if (nextMode === mode || saving) return;
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/v1/settings/allocation-mode", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allocationMode: nextMode }),
    });
    if (res.ok) {
      setMode(nextMode);
      setNotice(
        nextMode === "student_picks"
          ? "Updated: Students can now pick their exact room & bed."
          : "Updated: Students reserve a category; management assigns beds."
      );
      router.refresh();
    }
    setSaving(false);
  }

  return (
    <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Room Booking Mode (Role-Controlled)</span>
        </h2>
        {saving && <Loader2 className="h-4 w-4 animate-spin text-[#0E4A46]" />}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => selectMode("student_picks")}
          className={`rounded-[8px] border p-3.5 text-left transition-colors ${
            mode === "student_picks"
              ? "border-[#0E4A46] bg-[#E4F0EF]/50 ring-1 ring-[#0E4A46]"
              : "border-[#DFD6C5] bg-[#FAF6EF] hover:border-[#0E4A46]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-sm font-bold text-[#1B2321] flex items-center gap-1.5">
              <BedDouble className="h-4 w-4 text-[#0E4A46]" aria-hidden="true" />
              Students Pick Room &amp; Bed
            </span>
            {mode === "student_picks" && (
              <CheckCircle2 className="h-4 w-4 text-[#2F7D4F]" aria-hidden="true" />
            )}
          </div>
          <p className="mt-1 text-xs text-[#4B5955]">
            Live bed picker on application · 48h hold locked on submit.
          </p>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => selectMode("manager_assigns")}
          className={`rounded-[8px] border p-3.5 text-left transition-colors ${
            mode === "manager_assigns"
              ? "border-[#0E4A46] bg-[#E4F0EF]/50 ring-1 ring-[#0E4A46]"
              : "border-[#DFD6C5] bg-[#FAF6EF] hover:border-[#0E4A46]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-sm font-bold text-[#1B2321]">
              Reserve Category · Manager Assigns
            </span>
            {mode === "manager_assigns" && (
              <CheckCircle2 className="h-4 w-4 text-[#2F7D4F]" aria-hidden="true" />
            )}
          </div>
          <p className="mt-1 text-xs text-[#4B5955]">
            Students pick category &amp; floor · Management assigns beds on floor map.
          </p>
        </button>
      </div>

      {notice && (
        <p role="status" className="text-xs font-medium text-[#1E5936]">
          {notice}
        </p>
      )}
    </section>
  );
}
