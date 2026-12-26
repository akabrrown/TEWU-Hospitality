"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, Search, Shirt, Tag } from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";
import type { RoleName } from "@/lib/auth/permissions";

interface LaundryCard {
  id: string;
  studentName: string;
  roomNumber: string;
  status: "requested" | "received" | "washing" | "ready" | "collected";
  itemCount: number;
  verifiedCount?: number;
  tagNo?: string;
  notes?: string;
  updatedAt: string;
}

const COLUMNS: {
  key: LaundryCard["status"];
  title: string;
  next?: LaundryCard["status"];
  nextLabel?: string;
}[] = [
  { key: "requested", title: "Requested", next: "received", nextLabel: "Verify & Receive" },
  { key: "received", title: "Received", next: "washing", nextLabel: "Start Washing" },
  { key: "washing", title: "Washing", next: "ready", nextLabel: "Mark Ready" },
  { key: "ready", title: "Ready", next: "collected", nextLabel: "Confirm Collected" },
  { key: "collected", title: "Collected" },
];

export function LaundryBoard({ role }: { role: RoleName }) {
  const [items, setItems] = useState<LaundryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<"all" | LaundryCard["status"]>("all");
  const [search, setSearch] = useState("");
  const [countById, setCountById] = useState<Record<string, string>>({});
  const [tagById, setTagById] = useState<Record<string, string>>({});

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/v1/laundry", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Could not load laundry batches.");
      const json = await res.json();
      setItems(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load laundry batches.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function advance(card: LaundryCard, nextStatus: LaundryCard["status"]) {
    setBusyId(card.id);
    setError(null);
    setFeedback(null);

    let verifiedCount: number | undefined;
    let tagNo: string | undefined;

    if (nextStatus === "received") {
      const parsedCount = Number(countById[card.id] ?? card.itemCount);
      if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 60) {
        setError("Enter a valid verified garment count between 1 and 60.");
        setBusyId(null);
        return;
      }
      verifiedCount = parsedCount;
      tagNo =
        (tagById[card.id] ?? "").trim().toUpperCase() ||
        `TW-L-${card.roomNumber}-${String(Math.floor(10 + Math.random() * 89))}`;
    }

    try {
      const res = await fetch(`/api/v1/laundry/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, verifiedCount, tagNo }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not update laundry batch.");
        return;
      }
      setFeedback(
        `${card.studentName} (Rm ${card.roomNumber}) moved to ${nextStatus}${tagNo ? ` · Tag ${tagNo}` : ""}.`
      );
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.roomNumber.toLowerCase().includes(q) ||
        (item.tagNo ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const mobileItems = useMemo(
    () =>
      activeStage === "all"
        ? filtered
        : filtered.filter((i) => i.status === activeStage),
    [filtered, activeStage]
  );

  function renderCard(card: LaundryCard) {
    const col = COLUMNS.find((c) => c.key === card.status)!;
    const isReceiving = card.status === "requested";
    const countMismatch =
      card.verifiedCount !== undefined && card.verifiedCount !== card.itemCount;

    return (
      <article
        key={card.id}
        className="rounded-[14px] border border-[#DFD6C5] bg-white p-4 space-y-3 shadow-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-heading text-sm font-bold text-[#1B2321] truncate">
              {card.studentName}
            </p>
            <p className="text-xs text-[#4B5955]">
              Room <span className="font-mono font-semibold text-[#0E4A46]">{card.roomNumber}</span>
              {" · "}
              {card.verifiedCount !== undefined
                ? `${card.verifiedCount} verified`
                : `${card.itemCount} items`}
            </p>
          </div>
          <StatusChip
            label={card.status}
            tone={
              card.status === "collected" || card.status === "ready"
                ? "moss"
                : card.status === "washing"
                ? "teal"
                : "amber"
            }
            icon={card.status === "collected" || card.status === "ready" ? "check" : "clock"}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {card.tagNo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2.5 py-0.5 font-mono font-bold text-[#0E4A46]">
              <Tag className="h-3 w-3" aria-hidden="true" />
              {card.tagNo}
            </span>
          )}
          {countMismatch && (
            <span className="rounded-full bg-[#FBF1DF] px-2.5 py-0.5 font-semibold text-[#8F5B0C]">
              Submitted {card.itemCount} · Counted {card.verifiedCount}
            </span>
          )}
        </div>

        {card.notes && (
          <p className="rounded-[8px] bg-[#FAF6EF] px-2.5 py-1.5 text-[11px] text-[#4B5955]">
            {card.notes}
          </p>
        )}

        <p className="text-[11px] text-[#4B5955] tabular-nums">
          Updated {formatAccraDateTime(card.updatedAt)}
        </p>

        {/* Verified Item Count & Bag Tag Entry when Receiving */}
        {isReceiving && (
          <div className="grid grid-cols-2 gap-2 border-t border-[#F2ECE0] pt-2.5">
            <div>
              <label
                htmlFor={`cnt-${card.id}`}
                className="block text-[10px] font-semibold uppercase text-[#4B5955] mb-1"
              >
                Counted items
              </label>
              <input
                id={`cnt-${card.id}`}
                type="number"
                min={1}
                max={60}
                value={countById[card.id] ?? String(card.itemCount)}
                onChange={(e) => setCountById((p) => ({ ...p, [card.id]: e.target.value }))}
                className="w-full min-h-[38px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-2.5 text-xs font-semibold tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`tag-${card.id}`}
                className="block text-[10px] font-semibold uppercase text-[#4B5955] mb-1"
              >
                Bag Tag #
              </label>
              <input
                id={`tag-${card.id}`}
                maxLength={16}
                placeholder={`TW-L-${card.roomNumber}`}
                value={tagById[card.id] ?? ""}
                onChange={(e) => setTagById((p) => ({ ...p, [card.id]: e.target.value.toUpperCase() }))}
                className="w-full min-h-[38px] rounded-[8px] border border-[#DFD6C5] bg-[#FAF6EF] px-2.5 text-xs font-mono uppercase"
              />
            </div>
          </div>
        )}

        {col.next && (
          <button
            type="button"
            disabled={busyId === card.id}
            onClick={() => void advance(card, col.next!)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-3.5 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
          >
            {busyId === card.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <span>{col.nextLabel ?? `Move to ${col.next}`}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-[20px] bg-[#0E4A46] p-5 sm:p-6 text-white shadow-[0_14px_38px_rgba(14,74,70,0.18)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EBD2A4]">
              {role === "manager" ? "Manager Oversight · Laundry Floor" : "On-Site Laundry Desk"}
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
              <Shirt className="h-6 w-6 text-[#EBD2A4] shrink-0" aria-hidden="true" />
              <span>Laundry Operations Board</span>
            </h1>
            <p className="text-sm text-white/80">
              Verify physical garment counts on intake, tag each bag, and advance batches through collection.
            </p>
          </div>

          <div className="relative w-full sm:max-w-[260px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/65"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, room, or tag…"
              className="w-full min-h-[42px] rounded-full border border-white/25 bg-white/12 pl-10 pr-4 text-xs text-white placeholder:text-white/60 outline-none focus:border-[#EBD2A4]"
            />
          </div>
        </div>
      </section>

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
          className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-full bg-[#8B2323] px-3 py-1 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          <div className="h-44 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Stage Filter View (< xl) */}
          <div className="xl:hidden space-y-4">
            <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
              <div
                role="tablist"
                aria-label="Filter laundry stages"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD6C5] bg-[#F2ECE0]/80 p-1 whitespace-nowrap"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeStage === "all"}
                  onClick={() => setActiveStage("all")}
                  className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    activeStage === "all" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                  }`}
                >
                  All ({filtered.length})
                </button>
                {COLUMNS.map((col) => {
                  const count = filtered.filter((i) => i.status === col.key).length;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      role="tab"
                      aria-selected={activeStage === col.key}
                      onClick={() => setActiveStage(col.key)}
                      className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        activeStage === col.key ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
                      }`}
                    >
                      {col.title} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {mobileItems.length === 0 ? (
              <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
                No laundry batches in this stage.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {mobileItems.map((card) => renderCard(card))}
              </div>
            )}
          </div>

          {/* Wide Desktop 5-Column Kanban Board (xl+) */}
          <div className="hidden xl:grid gap-4 xl:grid-cols-5">
            {COLUMNS.map((col) => {
              const colItems = filtered.filter((i) => i.status === col.key);
              return (
                <section
                  key={col.key}
                  className="rounded-[16px] border border-[#DFD6C5] bg-[#F2ECE0]/55 p-3 space-y-3 min-h-[320px]"
                >
                  <div className="flex items-center justify-between border-b border-[#DFD6C5] pb-2 px-1">
                    <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#0E4A46]">
                      {col.title}
                    </h2>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#1B2321] tabular-nums">
                      {colItems.length}
                    </span>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="text-xs text-[#4B5955] py-6 text-center">No batches</p>
                  ) : (
                    colItems.map((card) => renderCard(card))
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
