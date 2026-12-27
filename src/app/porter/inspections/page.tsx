"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, ClipboardCheck, Loader2, WifiOff } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { createInspectionSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime } from "@/lib/format";

interface Inspection {
  id: string;
  roomNumber: string;
  inspectorName?: string;
  score: number;
  notes: string;
  checklist?: Record<string, boolean>;
  inspectedAt: string;
  syncedFromOffline?: boolean;
}

interface RoomOption {
  roomNumber: string;
  floor: string;
  categoryName: string;
}

const CHECKLIST_ITEMS = [
  { key: "cleanliness", label: "Cleanliness & floors" },
  { key: "electrical", label: "Lights, sockets & AC" },
  { key: "plumbing", label: "Bath, taps & drains" },
  { key: "locks", label: "Door & window locks" },
  { key: "furniture", label: "Beds, desks & chairs" },
  { key: "inventory", label: "Room inventory complete" },
] as const;

const OFFLINE_QUEUE_KEY = "tewu_porter_offline_queue_v1";

export default function PorterInspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [roomNumber, setRoomNumber] = useState("034");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    cleanliness: true,
    electrical: true,
    plumbing: true,
    locks: true,
    furniture: true,
    inventory: true,
  });
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ roomNumber?: string; notes?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const computedScore = useMemo(() => {
    const passed = CHECKLIST_ITEMS.filter((item) => checklist[item.key]).length;
    return Math.round((passed / CHECKLIST_ITEMS.length) * 100);
  }, [checklist]);

  async function load() {
    try {
      const res = await fetch("/api/v1/operations");
      if (!res.ok) return;
      const json = await res.json();
      setInspections(json.data.inspections ?? []);
      setRooms(json.data.rooms ?? []);
    } catch {
      // Offline mode
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function toggleItem(key: string) {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = createInspectionSchema.safeParse({
      roomNumber,
      score: computedScore,
      notes,
      checklist,
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        roomNumber: errs.roomNumber?.[0],
        notes: errs.notes?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = { kind: "inspection", ...parsed.data };
      if (!navigator.onLine) {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        const queue = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
        queue.push(payload);
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        setFeedback(`Room ${roomNumber} inspection saved offline. It will sync when you are back online.`);
        setNotes("");
        return;
      }

      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not save inspection.");
        return;
      }

      setFeedback(`Room ${roomNumber} inspection recorded (${computedScore}/100).`);
      setNotes("");
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Floor Operations · 79 Rooms
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Room Inspections
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Run the 6-point room checklist during patrols, check-ins, or check-outs. Works offline.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Interactive 6-Point Checklist Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-6 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>6-Point Inspection</span>
              </h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  computedScore >= 80
                    ? "bg-[#E6F3EB] text-[#1E5936]"
                    : computedScore >= 50
                    ? "bg-[#FBF1DF] text-[#8F5B0C]"
                    : "bg-[#FBEAEA] text-[#8B2323]"
                }`}
              >
                Score: {computedScore}/100
              </span>
            </div>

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
              <label htmlFor="insRoom" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Room number
              </label>
              <select
                id="insRoom"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className={fieldInputClass(Boolean(fieldErrors.roomNumber))}
              >
                {rooms.length === 0 ? (
                  <option value="034">Room 034</option>
                ) : (
                  rooms.map((r) => (
                    <option key={r.roomNumber} value={r.roomNumber}>
                      Room {r.roomNumber} · {r.floor} ({r.categoryName})
                    </option>
                  ))
                )}
              </select>
              <FieldError id="insRoom-err" message={fieldErrors.roomNumber} />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1B2321]">Checklist items (tap to toggle)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHECKLIST_ITEMS.map((item) => {
                  const ok = Boolean(checklist[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleItem(item.key)}
                      aria-pressed={ok}
                      className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${
                        ok
                          ? "border-[#0E4A46] bg-[#0E4A46]/8 text-[#0E4A46]"
                          : "border-[#E8BDBD] bg-[#FBEAEA]/60 text-[#8B2323]"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          ok ? "bg-[#0E4A46] text-white" : "bg-[#A32D2D] text-white"
                        }`}
                      >
                        {ok ? <Check className="h-3 w-3" /> : "!"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="insNotes" className="block text-xs font-semibold text-[#1B2321] mb-1">
                Findings &amp; follow-up notes
              </label>
              <textarea
                id="insNotes"
                rows={3}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (fieldErrors.notes) setFieldErrors((p) => ({ ...p, notes: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.notes)}
                aria-describedby={fieldErrors.notes ? "insNotes-err" : undefined}
                placeholder="Summarize room condition or any repairs needed..."
                className={`${fieldInputClass(Boolean(fieldErrors.notes))} py-2.5`}
              />
              <FieldError id="insNotes-err" message={fieldErrors.notes} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Save Room Inspection</span>
            </button>
          </form>

          {/* Inspection History */}
          <section className="lg:col-span-6 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Recent Inspection Records ({inspections.length})
            </h2>
            {inspections.length === 0 ? (
              <div className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                No room inspections logged yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {inspections.map((ins) => (
                  <li key={ins.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-heading text-sm font-bold text-[#1B2321]">
                        Room {ins.roomNumber}
                      </p>
                      <div className="flex items-center gap-2">
                        {ins.syncedFromOffline && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2 py-0.5 text-[10px] font-medium text-[#4B5955]">
                            <WifiOff className="h-2.5 w-2.5" aria-hidden="true" />
                            Synced
                          </span>
                        )}
                        <StatusChip
                          label={`${ins.score}/100`}
                          tone={ins.score >= 80 ? "moss" : ins.score >= 50 ? "amber" : "brick"}
                          icon="check"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-[#4B5955] leading-relaxed">{ins.notes}</p>
                    <p className="text-[11px] text-[#4B5955] tabular-nums">
                      {ins.inspectorName ?? "Porter Desk"} · {formatAccraDateTime(ins.inspectedAt)}
                    </p>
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
