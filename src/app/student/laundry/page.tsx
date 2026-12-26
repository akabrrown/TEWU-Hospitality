"use client";

import { useEffect, useState } from "react";
import { Loader2, Shirt } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface LaundryItem {
  id: string;
  status: string;
  itemCount: number;
  verifiedCount?: number;
  tagNo?: string;
  notes?: string;
  requestedAt: string;
}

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

  return (
    <AppShell role="student" userName="Student">
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">Laundry Requests</h1>
          <p className="text-sm text-[#4B5955]">Log item counts and track status from Received to Ready for Collection.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="itemCount" className="block text-sm font-medium mb-1">Number of items</label>
              <input
                id="itemCount"
                type="number"
                min={1}
                max={60}
                required
                value={itemCount}
                onChange={(e) => setItemCount(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              />
            </div>
            <div>
              <label htmlFor="notes" className="block text-sm font-medium mb-1">Handling notes (optional)</label>
              <input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Wash whites separately"
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-[8px] bg-[#0E4A46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shirt className="h-4 w-4" />}
            <span>Submit Laundry Request</span>
          </button>
        </form>

        <div className="space-y-3">
          {loading ? (
            <div className="h-24 animate-pulse rounded-[10px] bg-[#F2ECE0]" />
          ) : items.length === 0 ? (
            <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 text-sm text-[#4B5955]">
              No laundry requests yet.
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#DFD6C5] bg-white p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1B2321]">
                    {item.itemCount} items {item.tagNo ? `· Tag ${item.tagNo}` : ""}
                  </p>
                  <p className="text-xs text-[#4B5955]">
                    {formatAccraDateTime(item.requestedAt)} {item.notes ? `· ${item.notes}` : ""}
                  </p>
                </div>
                <StatusChip
                  label={item.status}
                  tone={item.status === "ready" || item.status === "collected" ? "moss" : "teal"}
                  icon="clock"
                />
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
