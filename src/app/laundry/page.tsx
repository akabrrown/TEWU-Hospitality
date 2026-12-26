"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { formatAccraDateTime } from "@/lib/format";

interface LaundryCard {
  id: string;
  studentName: string;
  roomNumber: string;
  status: "requested" | "received" | "washing" | "ready" | "collected";
  itemCount: number;
  tagNo?: string;
  notes?: string;
  updatedAt: string;
}

const COLUMNS: { key: LaundryCard["status"]; title: string; next?: LaundryCard["status"] }[] = [
  { key: "requested", title: "Requested", next: "received" },
  { key: "received", title: "Received", next: "washing" },
  { key: "washing", title: "Washing", next: "ready" },
  { key: "ready", title: "Ready", next: "collected" },
  { key: "collected", title: "Collected" },
];

export default function LaundryBoardPage() {
  const [items, setItems] = useState<LaundryCard[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/v1/laundry");
    if (res.ok) {
      const json = await res.json();
      setItems(json.data);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function advance(id: string, nextStatus: LaundryCard["status"]) {
    setBusyId(id);
    const res = await fetch(`/api/v1/laundry/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        tagNo: nextStatus === "received" ? `TW-L-${Math.floor(100 + Math.random() * 899)}` : undefined,
      }),
    });
    if (res.ok) await load();
    setBusyId(null);
  }

  return (
    <AppShell role="laundry_staff" userName="Gifty Adjei">
      <div className="space-y-5">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">
            Laundry Operations Board
          </h1>
          <p className="text-sm text-[#4B5955]">
            Move student laundry batches through Received, Washing, Ready, and Collected. Students are notified at each step.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-5">
          {COLUMNS.map((col) => {
            const colItems = items.filter((i) => i.status === col.key);
            return (
              <section
                key={col.key}
                className="rounded-[10px] border border-[#DFD6C5] bg-[#F2ECE0]/50 p-3 space-y-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between border-b border-[#DFD6C5] pb-2">
                  <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#0E4A46]">
                    {col.title}
                  </h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#1B2321] tabular-nums">
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-xs text-[#4B5955] py-4 text-center">No batches</p>
                ) : (
                  colItems.map((card) => (
                    <article
                      key={card.id}
                      className="rounded-[8px] border border-[#DFD6C5] bg-white p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-xs font-bold text-[#1B2321]">{card.studentName}</p>
                        <span className="text-[11px] font-mono text-[#0E4A46]">Rm {card.roomNumber}</span>
                      </div>
                      <p className="text-xs text-[#4B5955]">
                        {card.itemCount} items {card.tagNo ? `· ${card.tagNo}` : ""}
                      </p>
                      <p className="text-[10px] text-[#4B5955]">
                        {formatAccraDateTime(card.updatedAt)}
                      </p>
                      {col.next && (
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => advance(card.id, col.next!)}
                          className="w-full min-h-[34px] inline-flex items-center justify-center gap-1 rounded-[6px] bg-[#0E4A46] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0A3835]"
                        >
                          {busyId === card.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <>
                              <span>Move to {col.next}</span>
                              <ArrowRight className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      )}
                    </article>
                  ))
                )}
              </section>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
