"use client";

import { useEffect, useState } from "react";
import { Loader2, Wrench } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface MaintenanceItem {
  id: string;
  roomNumber: string;
  category: string;
  priority: string;
  description: string;
  status: string;
  createdAt: string;
}

export default function StudentMaintenancePage() {
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [roomNumber, setRoomNumber] = useState("034");
  const [category, setCategory] = useState("Electrical");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = await fetch("/api/v1/maintenance");
    if (res.ok) {
      const json = await res.json();
      setItems(json.data);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/v1/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomNumber, category, priority, description }),
    });
    if (res.ok) {
      setDescription("");
      await load();
    }
    setSubmitting(false);
  }

  return (
    <AppShell role="student" userName="Student">
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0E4A46]">Maintenance &amp; Complaints</h1>
          <p className="text-sm text-[#4B5955]">Report room faults directly to hostel maintenance and track resolution.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-[10px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="roomNumber" className="block text-sm font-medium mb-1">Room number</label>
              <input
                id="roomNumber"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              />
            </div>
            <div>
              <label htmlFor="category" className="block text-sm font-medium mb-1">Category</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
              >
                {["Plumbing", "Electrical", "Furniture", "Air Conditioning", "Security", "Other"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="priority" className="block text-sm font-medium mb-1">Urgency</label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full min-h-[44px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="desc" className="block text-sm font-medium mb-1">Description</label>
            <textarea
              id="desc"
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the fault and exact location inside the room"
              className="w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-[8px] bg-[#0E4A46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
            <span>Log Maintenance Ticket</span>
          </button>
        </form>

        <div className="space-y-3">
          {items.map((m) => (
            <div key={m.id} className="rounded-[10px] border border-[#DFD6C5] bg-white p-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1B2321]">
                  Room {m.roomNumber} · {m.category}
                </p>
                <p className="text-sm text-[#4B5955] mt-0.5">{m.description}</p>
                <p className="text-xs text-[#4B5955] mt-1">{formatAccraDateTime(m.createdAt)}</p>
              </div>
              <StatusChip
                label={m.status.replace("_", " ")}
                tone={m.status === "resolved" || m.status === "closed" ? "moss" : "amber"}
                icon="alert"
              />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
