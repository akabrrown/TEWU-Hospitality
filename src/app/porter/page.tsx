"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, Loader2, UserPlus, WifiOff } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface Visitor {
  id: string;
  visitorName: string;
  idType: string;
  idLast4: string;
  hostStudentName: string;
  roomNumber: string;
  timeIn: string;
}

interface Inspection {
  id: string;
  roomNumber: string;
  score: number;
  notes: string;
  inspectedAt: string;
  syncedFromOffline?: boolean;
}

interface Resident {
  id: string;
  fullName: string;
  institutionName: string;
  roomNumber: string;
  bedNumber: string;
}

const OFFLINE_QUEUE_KEY = "tewu_porter_offline_queue_v1";

export default function PorterOpsPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [queuedCount, setQueuedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [visitorName, setVisitorName] = useState("");
  const [idType, setIdType] = useState("Ghana Card");
  const [idLast4, setIdLast4] = useState("");
  const [hostStudentId, setHostStudentId] = useState("stu-1");

  const [roomNumber, setRoomNumber] = useState("034");
  const [score, setScore] = useState(95);
  const [notes, setNotes] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/v1/operations");
      if (res.ok) {
        const json = await res.json();
        setVisitors(json.data.visitors);
        setInspections(json.data.inspections);
        setResidents(json.data.residents);
        if (json.data.residents[0] && !hostStudentId) {
          setHostStudentId(json.data.residents[0].id);
        }
      }
    } catch {
      // Offline mode
    }
  }

  async function flushOfflineQueue() {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!raw) return;
      const queue = JSON.parse(raw) as Record<string, unknown>[];
      if (!queue.length) return;
      for (const item of queue) {
        await fetch("/api/v1/operations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item, syncedFromOffline: true }),
        });
      }
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
      setQueuedCount(0);
      await load();
    } catch {
      // Still offline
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
    const onOnline = () => void flushOfflineQueue();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitOp(payload: Record<string, unknown>) {
    setSubmitting(true);
    try {
      if (!navigator.onLine) {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        const queue = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
        queue.push(payload);
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        setQueuedCount(queue.length);
        return;
      }
      const res = await fetch("/api/v1/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
              Porter Desk &amp; Floor Operations
            </h1>
            <p className="text-sm text-[#4B5955]">
              Log visitors (last 4 ID characters only) and room inspections. Works offline and syncs automatically.
            </p>
          </div>
          {queuedCount > 0 && (
            <button
              type="button"
              onClick={() => void flushOfflineQueue()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#8F5B0C] px-3 py-1 text-xs font-semibold text-white"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span>{queuedCount} waiting to sync</span>
            </button>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Visitor Log Form */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await submitOp({
                kind: "visitor",
                visitorName,
                idType,
                idLast4,
                hostStudentId,
              });
              setVisitorName("");
              setIdLast4("");
            }}
            className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Log Visitor (08:00–20:00)</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="vName" className="block text-xs font-medium mb-1">Visitor full name</label>
                <input
                  id="vName"
                  required
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                />
              </div>
              <div>
                <label htmlFor="vHost" className="block text-xs font-medium mb-1">Host resident</label>
                <select
                  id="vHost"
                  value={hostStudentId}
                  onChange={(e) => setHostStudentId(e.target.value)}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                >
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fullName} (Rm {r.roomNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="vIdType" className="block text-xs font-medium mb-1">ID Type</label>
                <select
                  id="vIdType"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                >
                  <option value="Ghana Card">Ghana Card</option>
                  <option value="Student ID">Student ID</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                </select>
              </div>
              <div>
                <label htmlFor="vLast4" className="block text-xs font-medium mb-1">Last 4 ID characters only</label>
                <input
                  id="vLast4"
                  required
                  minLength={4}
                  maxLength={4}
                  placeholder="4829"
                  value={idLast4}
                  onChange={(e) => setIdLast4(e.target.value)}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-[8px] bg-[#0E4A46] px-4 py-2 text-xs font-semibold text-white"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Check In Visitor</span>
            </button>
          </form>

          {/* Room Inspection Form */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await submitOp({
                kind: "inspection",
                roomNumber,
                score: Number(score),
                notes,
              });
              setNotes("");
            }}
            className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Room Inspection Checklist</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="insRoom" className="block text-xs font-medium mb-1">Room number</label>
                <input
                  id="insRoom"
                  required
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
                />
              </div>
              <div>
                <label htmlFor="insScore" className="block text-xs font-medium mb-1">Condition score (0–100)</label>
                <input
                  id="insScore"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="insNotes" className="block text-xs font-medium mb-1">Findings &amp; checklist notes</label>
              <input
                id="insNotes"
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cleanliness, electrical fittings, locks, mattress"
                className="w-full min-h-[42px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-[8px] bg-[#B34E28] px-4 py-2 text-xs font-semibold text-white"
            >
              <span>Record Inspection</span>
            </button>
          </form>
        </div>

        {/* Recent Logs */}
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">Today&apos;s Visitors</h2>
            <ul className="divide-y divide-[#F2ECE0] text-xs">
              {visitors.map((v) => (
                <li key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1B2321]">{v.visitorName}</p>
                    <p className="text-[#4B5955]">
                      Host: {v.hostStudentName} (Rm {v.roomNumber}) · {v.idType} ••••{v.idLast4}
                    </p>
                  </div>
                  <span className="text-[#4B5955] tabular-nums">{formatAccraDateTime(v.timeIn)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">Recent Inspections</h2>
            <ul className="divide-y divide-[#F2ECE0] text-xs">
              {inspections.map((ins) => (
                <li key={ins.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1B2321]">Room {ins.roomNumber}</p>
                    <p className="text-[#4B5955]">{ins.notes}</p>
                  </div>
                  <StatusChip label={`${ins.score}/100`} tone={ins.score >= 80 ? "moss" : "amber"} icon="check" />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
