"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, LogOut, Search, UserCheck } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface CheckInItem {
  allocationId: string;
  studentId: string;
  studentName: string;
  institutionName: string;
  phone: string;
  roomNumber: string;
  bedNumber: string;
  floor: string;
  categoryName: string;
  startsOn: string;
}

interface ActiveStay {
  allocationId: string;
  studentId: string;
  studentName: string;
  institutionName: string;
  roomNumber: string;
  bedNumber: string;
  floor: string;
  checkedInAt: string | null;
  checkinNotes: string;
}

export default function PorterCheckInPage() {
  const [tab, setTab] = useState<"checkin" | "checkout">("checkin");
  const [queue, setQueue] = useState<CheckInItem[]>([]);
  const [activeStays, setActiveStays] = useState<ActiveStay[]>([]);
  const [search, setSearch] = useState("");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/v1/operations");
      if (!res.ok) throw new Error("Failed to load check-in desk.");
      const json = await res.json();
      setQueue(json.data.checkInQueue ?? []);
      setActiveStays(json.data.activeStays ?? []);
    } catch {
      setError("Could not load check-in queue. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCheckIn(item: CheckInItem) {
    setBusyId(item.allocationId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/v1/allocations/${item.allocationId}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes:
            notesById[item.allocationId]?.trim() ||
            "Room keys handed over and initial condition verified.",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Check-in could not be completed.");
        return;
      }
      setFeedback(`${item.studentName} checked in to Room ${item.roomNumber} (${item.bedNumber}).`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckOut(stay: ActiveStay) {
    setBusyId(stay.allocationId);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/v1/allocations/${stay.allocationId}/check-out`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes:
            notesById[stay.allocationId]?.trim() ||
            "Room keys returned and checkout inspection signed off.",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Check-out could not be completed.");
        return;
      }
      setFeedback(`${stay.studentName} checked out from Room ${stay.roomNumber}.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredQueue = useMemo(
    () =>
      !q
        ? queue
        : queue.filter(
            (i) =>
              i.studentName.toLowerCase().includes(q) ||
              i.roomNumber.toLowerCase().includes(q) ||
              i.institutionName.toLowerCase().includes(q)
          ),
    [queue, q]
  );

  const filteredActive = useMemo(
    () =>
      !q
        ? activeStays
        : activeStays.filter(
            (i) =>
              i.studentName.toLowerCase().includes(q) ||
              i.roomNumber.toLowerCase().includes(q) ||
              i.institutionName.toLowerCase().includes(q)
          ),
    [activeStays, q]
  );

  return (
    <AppShell role="porter" userName="Samuel Tetteh">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Front Desk · Key Handover
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Resident Check-In &amp; Check-Out
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Verify confirmed bed allocations, issue room keys, and record check-out returns.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Check-in desk views"
            className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "checkin"}
              onClick={() => setTab("checkin")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "checkin" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Check-In ({queue.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "checkout"}
              onClick={() => setTab("checkout")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "checkout" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Active ({activeStays.length})
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5955]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resident name, room number, or school…"
            className="w-full min-h-[44px] rounded-full border border-[#DFD6C5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0E4A46]"
          />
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

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-40 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
            <div className="h-40 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          </div>
        ) : tab === "checkin" ? (
          filteredQueue.length === 0 ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-2">
              <UserCheck className="mx-auto h-7 w-7 text-[#2F7D4F]" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">
                No pending check-ins
              </p>
              <p className="text-xs text-[#4B5955]">
                Confirmed allocations with approved payments will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredQueue.map((item) => (
                <article
                  key={item.allocationId}
                  className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-base font-bold text-[#1B2321]">
                        {item.studentName}
                      </h2>
                      <p className="text-xs text-[#4B5955]">
                        {item.institutionName} · {item.phone}
                      </p>
                    </div>
                    <StatusChip label="Confirmed" tone="moss" icon="check" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-[#FAF6EF] p-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase text-[#4B5955]">Room</p>
                      <p className="font-heading font-bold text-[#0E4A46]">{item.roomNumber}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#4B5955]">Bed</p>
                      <p className="font-heading font-bold text-[#1B2321]">{item.bedNumber}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#4B5955]">Floor</p>
                      <p className="font-heading font-bold text-[#1B2321] truncate">{item.floor}</p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`note-${item.allocationId}`}
                      className="block text-xs font-medium text-[#4B5955] mb-1"
                    >
                      Key handover &amp; room condition note
                    </label>
                    <input
                      id={`note-${item.allocationId}`}
                      value={notesById[item.allocationId] ?? ""}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [item.allocationId]: e.target.value }))
                      }
                      placeholder="e.g. 2 keys issued, mattress & AC verified"
                      className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={busyId === item.allocationId}
                    onClick={() => void handleCheckIn(item)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0E4A46] px-5 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                  >
                    {busyId === item.allocationId ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Issue Keys &amp; Complete Check-In</span>
                  </button>
                </article>
              ))}
            </div>
          )
        ) : filteredActive.length === 0 ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
            No active checked-in residents match your search.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredActive.map((stay) => (
              <article
                key={stay.allocationId}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#1B2321]">
                      {stay.studentName}
                    </h2>
                    <p className="text-xs text-[#4B5955]">
                      Room {stay.roomNumber} ({stay.bedNumber}) · {stay.floor}
                    </p>
                  </div>
                  <StatusChip label="Checked In" tone="moss" icon="check" />
                </div>

                <p className="text-xs text-[#4B5955]">
                  Checked in:{" "}
                  <span className="font-medium text-[#1B2321] tabular-nums">
                    {stay.checkedInAt ? formatAccraDateTime(stay.checkedInAt) : "Recorded"}
                  </span>
                </p>

                <div>
                  <label
                    htmlFor={`out-${stay.allocationId}`}
                    className="block text-xs font-medium text-[#4B5955] mb-1"
                  >
                    Check-out inspection &amp; key return note
                  </label>
                  <input
                    id={`out-${stay.allocationId}`}
                    value={notesById[stay.allocationId] ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [stay.allocationId]: e.target.value }))
                    }
                    placeholder="e.g. Keys returned, no damage noted"
                    className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-sm"
                  />
                </div>

                <button
                  type="button"
                  disabled={busyId === stay.allocationId}
                  onClick={() => void handleCheckOut(stay)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-5 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                >
                  {busyId === stay.allocationId ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Confirm Key Return &amp; Check Out</span>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
