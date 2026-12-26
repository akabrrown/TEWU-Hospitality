"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock, Wrench } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface ComplaintItem {
  id: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
}

interface MaintenanceItem {
  id: string;
  roomNumber: string;
  category: string;
  priority: string;
  description: string;
  status: string;
  createdAt: string;
}

const PRIORITIES = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "urgent", label: "Urgent" },
];

export default function StudentMaintenancePage() {
  const [tab, setTab] = useState<"maintenance" | "complaints">("maintenance");
  const [items, setItems] = useState<MaintenanceItem[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [roomNumber, setRoomNumber] = useState("034");
  const [category, setCategory] = useState("Electrical");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [complaintDesc, setComplaintDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const [mRes, cRes] = await Promise.all([
      fetch("/api/v1/maintenance"),
      fetch("/api/v1/student/complaints"),
    ]);
    if (mRes.ok) {
      const json = await mRes.json();
      setItems(json.data);
    }
    if (cRes.ok) {
      const json = await cRes.json();
      setComplaints(json.data);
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

  async function handleComplaintSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/v1/student/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, description: complaintDesc }),
    });
    if (res.ok) {
      setSubject("");
      setComplaintDesc("");
      await load();
    }
    setSubmitting(false);
  }

  return (
    <AppShell role="student" userName="Resident">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
              Room Care &amp; Confidential Support
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
              Maintenance &amp; Complaints
            </h1>
          </div>

          <div className="inline-flex rounded-full border border-[#DFD6C5] bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("maintenance")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                tab === "maintenance" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Maintenance ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("complaints")}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                tab === "complaints" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Private Complaints ({complaints.length})
            </button>
          </div>
        </div>

        {tab === "complaints" ? (
          <>
            <form
              onSubmit={handleComplaintSubmit}
              className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4"
            >
              <p className="text-xs text-[#4B5955] flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#0E4A46]" aria-hidden="true" />
                <span>Confidential — visible only to you and hostel management.</span>
              </p>
              <div>
                <label htmlFor="cmpSubj" className="block text-sm font-medium mb-1.5">Subject</label>
                <input
                  id="cmpSubj"
                  required
                  minLength={4}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your concern"
                  className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4"
                />
              </div>
              <div>
                <label htmlFor="cmpDesc" className="block text-sm font-medium mb-1.5">Details</label>
                <textarea
                  id="cmpDesc"
                  rows={4}
                  required
                  minLength={10}
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  placeholder="Share details so management can resolve it promptly"
                  className="w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Submit Private Complaint</span>
              </button>
            </form>

            <div className="space-y-3">
              {complaints.length === 0 ? (
                <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 text-center text-xs text-[#4B5955]">
                  No complaints submitted.
                </div>
              ) : (
                complaints.map((c) => (
                  <article key={c.id} className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-heading text-sm font-bold text-[#1B2321]">{c.subject}</p>
                      <p className="text-sm text-[#4B5955] mt-1">{c.description}</p>
                      <p className="text-[11px] text-[#4B5955] mt-1">{formatAccraDateTime(c.createdAt)}</p>
                    </div>
                    <StatusChip label={c.status} tone="amber" icon="clock" />
                  </article>
                ))
              )}
            </div>
          </>
        ) : (
        <>

        <form
          onSubmit={handleSubmit}
          className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roomNumber" className="block text-sm font-medium mb-1.5">
                Room number
              </label>
              <input
                id="roomNumber"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 font-semibold tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="category" className="block text-sm font-medium mb-1.5">
                Fault category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              >
                {["Plumbing", "Electrical", "Furniture", "Air Conditioning", "Security", "Other"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium">Urgency</span>
            <div className="grid grid-cols-4 gap-2">
              {PRIORITIES.map((p) => {
                const active = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`min-h-[40px] rounded-[8px] border text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                        : "border-[#DFD6C5] bg-[#FAF6EF] text-[#1B2321] hover:border-[#0E4A46]"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="desc" className="block text-sm font-medium mb-1.5">
              Describe the issue
            </label>
            <textarea
              id="desc"
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Bathroom tap dripping or desk socket loose"
              className="w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] p-3.5"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
            <span>Log Maintenance Ticket</span>
          </button>
        </form>

        <div className="space-y-3">
          {items.length === 0 ? (
            <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-8 text-center space-y-2">
              <Wrench className="mx-auto h-8 w-8 text-[#0E4A46]/50" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">No open tickets</p>
              <p className="text-xs text-[#4B5955]">
                Everything in your room is reported clear. Log any fault above for rapid repair.
              </p>
            </div>
          ) : (
            items.map((m) => (
              <article
                key={m.id}
                className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="font-heading text-sm font-bold text-[#1B2321]">
                    Room {m.roomNumber} · {m.category}{" "}
                    <span className="ml-1 rounded-full bg-[#F2ECE0] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#4B5955]">
                      {m.priority}
                    </span>
                  </p>
                  <p className="text-sm text-[#4B5955]">{m.description}</p>
                  <p className="text-[11px] text-[#4B5955]">{formatAccraDateTime(m.createdAt)}</p>
                </div>
                <StatusChip
                  label={m.status.replace("_", " ")}
                  tone={m.status === "resolved" || m.status === "closed" ? "moss" : "amber"}
                  icon={m.status === "resolved" || m.status === "closed" ? "check" : "alert"}
                />
              </article>
            ))
          )}
        </div>
        </>
        )}
      </div>
    </AppShell>
  );
}
