"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, Search, Shirt, Tag } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { walkInLaundrySchema } from "@/lib/domain/schemas";

interface ResidentOption {
  id: string;
  fullName: string;
  roomNumber: string;
}

export default function LaundryDropOffPage() {
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [query, setQuery] = useState("");
  const [studentId, setStudentId] = useState("");
  const [itemCount, setItemCount] = useState("10");
  const [tagNo, setTagNo] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/v1/laundry/drop-off", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        setResidents(json.data.residents ?? []);
      }
    }
    void load();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return residents.slice(0, 6);
    return residents
      .filter(
        (r) =>
          r.fullName.toLowerCase().includes(q) || r.roomNumber.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [residents, query]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = walkInLaundrySchema.safeParse({
      studentId,
      itemCount: Number(itemCount),
      tagNo,
      notes: notes || undefined,
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        studentId: errs.studentId?.[0],
        itemCount: errs.itemCount?.[0],
        tagNo: errs.tagNo?.[0],
        notes: errs.notes?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/laundry/drop-off", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not log walk-in drop-off.");
        return;
      }
      setFeedback(
        `Received ${parsed.data.itemCount} items for ${json.data.studentName} (Rm ${json.data.roomNumber}) · Tag ${json.data.tagNo}.`
      );
      setStudentId("");
      setQuery("");
      setItemCount("10");
      setTagNo("");
      setNotes("");
      setFieldErrors({});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="laundry_staff" userName="Gifty Adjei">
      <div className="space-y-6 max-w-2xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Intake Counter · Direct Drop-Off
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Walk-In Laundry Drop-Off
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Count garments at the desk, attach a physical bag tag, and send directly to the Received queue.
            </p>
          </div>
          <Link
            href="/laundry"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4A46] hover:text-[#B34E28]"
          >
            <span>Open Wash Board</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-5"
        >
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

          {/* Searchable Room / Resident Picker */}
          <div className="space-y-2">
            <label htmlFor="resSearch" className="block text-xs font-semibold text-[#1B2321]">
              Resident (search by room # or name)
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#4B5955]"
                aria-hidden="true"
              />
              <input
                id="resSearch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type room 034 or student name…"
                className={`${fieldInputClass(Boolean(fieldErrors.studentId))} pl-9`}
              />
            </div>
            <div className="max-h-40 overflow-y-auto rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF]/60 divide-y divide-[#DFD6C5]/60">
              {matches.map((r) => {
                const picked = studentId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setStudentId(r.id);
                      setQuery(`${r.fullName} (Rm ${r.roomNumber})`);
                      if (!tagNo) {
                        setTagNo(`TW-L-${r.roomNumber}-${String(Math.floor(10 + Math.random() * 89))}`);
                      }
                      if (fieldErrors.studentId) setFieldErrors((p) => ({ ...p, studentId: undefined }));
                    }}
                    className={`w-full px-3 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      picked ? "bg-[#0E4A46] text-white font-semibold" : "hover:bg-white text-[#1B2321]"
                    }`}
                  >
                    <span className="truncate">{r.fullName}</span>
                    <span className={picked ? "text-[#EBD2A4]" : "text-[#4B5955]"}>Rm {r.roomNumber}</span>
                  </button>
                );
              })}
            </div>
            <FieldError id="resSearch-err" message={fieldErrors.studentId} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wCount" className="block text-xs font-semibold mb-1">
                Verified garment count
              </label>
              <input
                id="wCount"
                type="number"
                min={1}
                max={60}
                value={itemCount}
                onChange={(e) => {
                  setItemCount(e.target.value);
                  if (fieldErrors.itemCount) setFieldErrors((p) => ({ ...p, itemCount: undefined }));
                }}
                className={`${fieldInputClass(Boolean(fieldErrors.itemCount))} tabular-nums`}
              />
              <FieldError id="wCount-err" message={fieldErrors.itemCount} />
            </div>

            <div>
              <label htmlFor="wTag" className="block text-xs font-semibold mb-1 flex items-center gap-1">
                <Tag className="h-3 w-3 text-[#0E4A46]" aria-hidden="true" />
                <span>Bag Tag #</span>
              </label>
              <input
                id="wTag"
                maxLength={20}
                value={tagNo}
                onChange={(e) => {
                  setTagNo(e.target.value.toUpperCase());
                  if (fieldErrors.tagNo) setFieldErrors((p) => ({ ...p, tagNo: undefined }));
                }}
                placeholder="TW-L-034-12"
                className={`${fieldInputClass(Boolean(fieldErrors.tagNo))} font-mono uppercase`}
              />
              <FieldError id="wTag-err" message={fieldErrors.tagNo} />
            </div>
          </div>

          <div>
            <label htmlFor="wNotes" className="block text-xs font-semibold mb-1">
              Care instructions (optional)
            </label>
            <input
              id="wNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Separate white shirts, cold wash only"
              className={fieldInputClass(false)}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Shirt className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Log Drop-Off &amp; Print Tag</span>
          </button>
        </form>
      </div>
    </AppShell>
  );
}
