"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Shield } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface DataReq {
  id: string;
  requestType: string;
  status: string;
  dueAt: string;
  createdAt: string;
}

interface ConsentItem {
  id: string;
  documentType: string;
  version: string;
  acceptedAt: string;
}

export default function StudentPrivacyPage() {
  const [requests, setRequests] = useState<DataReq[]>([]);
  const [consents, setConsents] = useState<ConsentItem[]>([]);
  const [requestType, setRequestType] = useState<"access" | "correction" | "deletion" | "objection">("access");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = await fetch("/api/v1/privacy/requests");
    if (res.ok) {
      const json = await res.json();
      setRequests(json.data.requests);
      setConsents(json.data.consents);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/v1/privacy/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestType, note }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.detail ?? "Could not submit privacy request.");
    } else {
      setNote("");
      await load();
    }
    setSubmitting(false);
  }

  return (
    <AppShell role="student" userName="Resident">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            Ghana Data Protection Act (Act 843)
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            Privacy &amp; Consent Records
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-[14px] border border-[#DFD6C5] bg-white p-6 space-y-4"
        >
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Submit a Data Request
          </h2>
          {error && (
            <div role="alert" className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]">
              {error}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reqType" className="block text-sm font-medium mb-1.5">
                Request type
              </label>
              <select
                id="reqType"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as typeof requestType)}
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5"
              >
                <option value="access">Access my personal data</option>
                <option value="correction">Request data correction</option>
                <option value="objection">Object to processing</option>
                <option value="deletion">Request account deletion</option>
              </select>
            </div>
            <div>
              <label htmlFor="note" className="block text-sm font-medium mb-1.5">
                Details (optional)
              </label>
              <input
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Clarify what needs review"
                className="w-full min-h-[46px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#0E4A46] px-6 text-sm font-semibold text-white hover:bg-[#0A3835]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            <span>Submit Request</span>
          </button>
        </form>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Recorded Consents
            </h2>
            <ul className="divide-y divide-[#F2ECE0] text-xs">
              {consents.map((c) => (
                <li key={c.id} className="py-3 flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1B2321] capitalize flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2F7D4F]" aria-hidden="true" />
                    {c.documentType.replace("_", " ")} ({c.version})
                  </span>
                  <span className="text-[#4B5955] tabular-nums">{formatAccraDateTime(c.acceptedAt)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Open Data Requests
            </h2>
            {requests.length === 0 ? (
              <p className="text-xs text-[#4B5955] py-3">
                No active data requests. Financial records are retained for 6 years as required by law.
              </p>
            ) : (
              <ul className="divide-y divide-[#F2ECE0] text-xs">
                {requests.map((r) => (
                  <li key={r.id} className="py-3 flex items-center justify-between gap-2">
                    <span className="font-semibold capitalize">{r.requestType}</span>
                    <StatusChip label={r.status} tone="amber" icon="clock" />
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
