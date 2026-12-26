"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Shirt, Sparkles } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface LaundryItem {
  id: string;
  status: "requested" | "received" | "washing" | "ready" | "collected";
  itemCount: number;
  verifiedCount?: number;
  tagNo?: string;
  notes?: string;
  requestedAt: string;
}

const STAGES: LaundryItem["status"][] = ["requested", "received", "washing", "ready", "collected"];

export default function StudentLaundryPage() {
  const [items, setItems] = useState<LaundryItem[]>([]);
  const [itemCount, setItemCount] = useState(5);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/v1/laundry");
    if (res.ok) {
      const json = await res.json();
      setItems(json.data);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/v1/laundry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemCount: Number(itemCount), notes }),
    });
    if (res.ok) {
      setNotes("");
      await load();
    }
    setSubmitting(false);
  }

  const activeCount = items.filter((i) => i.status !== "collected").length;
  const readyCount = items.filter((i) => i.status === "ready").length;

  return (
    <AppShell role="student" userName="Resident">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              On-Site Service
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Laundry Tracker
            </h1>
          </div>
          <div className="flex gap-2">
            <StatusChip label={`${activeCount} active`} tone="teal" icon="clock" />
            {readyCount > 0 && (
              <StatusChip label={`${readyCount} ready for pickup`} tone="moss" icon="check" />
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4"
        >
          <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
            <span>New Laundry Drop-Off</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="itemCount" className="block text-sm font-medium mb-1.5">
                Number of garments (1–60)
              </label>
              <input
                id="itemCount"
                type="number"
                min={1}
                max={60}
                required
                value={itemCount}
                onChange={(e) => setItemCount(Number(e.target.value))}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 font-semibold tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="notes" className="block text-sm font-medium mb-1.5">
                Care instructions (optional)
              </label>
              <input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Wash whites separately, gentle cycle"
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835] transition-colors"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shirt className="h-4 w-4" />}
            <span>Submit Laundry Request</span>
          </button>
        </form>

        <div className="space-y-3">
          {loading ? (
            <div className="h-28 animate-pulse rounded-[14px] bg-[#F2ECE0]" />
          ) : items.length === 0 ? (
            <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-8 text-center space-y-2">
              <Shirt className="mx-auto h-8 w-8 text-[#0E4A46]/50" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">No laundry batches yet</p>
              <p className="text-xs text-[#4B5955]">
                Submit a drop-off request above to track it live from wash to pickup.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const stageIdx = STAGES.indexOf(item.status);
              return (
                <article
                  key={item.id}
                  className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-heading text-base font-bold text-[#1B2321]">
                        {item.itemCount} items{" "}
                        {item.tagNo && (
                          <span className="font-mono text-xs font-medium text-[#0E4A46]">
                            · Tag {item.tagNo}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#4B5955]">
                        {formatAccraDateTime(item.requestedAt)}
                        {item.notes ? ` · ${item.notes}` : ""}
                      </p>
                    </div>
                    <StatusChip
                      label={item.status}
                      tone={item.status === "ready" || item.status === "collected" ? "moss" : "teal"}
                      icon={item.status === "ready" || item.status === "collected" ? "check" : "clock"}
                    />
                  </div>

                  <ol className="grid grid-cols-5 gap-1.5">
                    {STAGES.map((st, idx) => {
                      const done = idx <= stageIdx;
                      return (
                        <li key={st} className="space-y-1">
                          <div className={`h-1.5 rounded-full ${done ? "bg-[#0E4A46]" : "bg-[#E6DEC9]"}`} />
                          <span className={`flex items-center gap-1 text-[10px] capitalize ${done ? "text-[#0E4A46] font-semibold" : "text-[#4B5955]"}`}>
                            {done && <CheckCircle2 className="h-3 w-3 shrink-0 text-[#2F7D4F]" />}
                            <span className="truncate">{st}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </article>
              );
            })
          )}
        </div>
      </div>
    </AppShell>
  );
}
