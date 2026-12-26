"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Shield, XCircle } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

interface DataRequest {
  id: string;
  userId: string;
  userName: string;
  requestType: "access" | "correction" | "deletion" | "objection";
  status: "open" | "in_review" | "completed" | "declined";
  dueAt: string;
  outcomeNote?: string;
  createdAt: string;
}

export default function AdminPrivacyPage() {
  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [consentCounts, setConsentCounts] = useState<Record<string, number>>({});
  const [totalConsents, setTotalConsents] = useState(0);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/v1/admin/privacy", { credentials: "same-origin" });
      if (res.ok) {
        const json = await res.json();
        setRequests(json.data.requests ?? []);
        setConsentCounts(json.data.consentCounts ?? {});
        setTotalConsents(json.data.totalConsents ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function decide(requestId: string, status: "in_review" | "completed" | "declined") {
    setError(null);
    setFeedback(null);
    const outcomeNote =
      noteById[requestId]?.trim() ||
      (status === "in_review" ? "Assigned to DPO for Act 843 review." : "");
    if (outcomeNote.length < 4) {
      setError("Enter a brief compliance outcome note (at least 4 characters) before completing or declining.");
      return;
    }

    setBusyId(requestId);
    try {
      const res = await fetch("/api/v1/admin/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, status, outcomeNote }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not update request.");
        return;
      }
      setFeedback(`Data subject request marked ${status.replace("_", " ")} and logged.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell role="super_admin" userName="System Admin">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Ghana Data Protection Act, 2012 (Act 843)
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46] flex items-center gap-2">
            <Shield className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>Privacy Requests &amp; Consent Ledger</span>
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Process resident data access, correction, objection, and deletion requests within the 14-day SLA.
          </p>
        </div>

        {/* Consent Summary */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
            <p className="text-[11px] uppercase text-[#4B5955]">Total Consents</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#0E4A46] tabular-nums">
              {totalConsents}
            </p>
          </div>
          {Object.entries(consentCounts)
            .slice(0, 3)
            .map(([docType, count]) => (
              <div key={docType} className="rounded-[14px] border border-[#DFD6C5] bg-white p-4">
                <p className="text-[11px] uppercase text-[#4B5955] truncate">
                  {docType.replace("_", " ")}
                </p>
                <p className="mt-1 font-heading text-2xl font-extrabold text-[#2F7D4F] tabular-nums">
                  {count}
                </p>
              </div>
            ))}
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
            className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-xs font-medium text-[#8B2323]"
          >
            {error}
          </div>
        )}

        <section className="space-y-3">
          <h2 className="font-heading text-base font-bold text-[#0E4A46]">
            Data Subject Requests ({requests.length})
          </h2>

          {loading ? (
            <div className="h-32 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
          ) : requests.length === 0 ? (
            <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-2">
              <Shield className="mx-auto h-7 w-7 text-[#2F7D4F]" aria-hidden="true" />
              <p className="font-heading text-base font-bold text-[#1B2321]">
                No data subject requests
              </p>
              <p className="text-xs text-[#4B5955]">
                Requests submitted by students from `/student/privacy` appear here with 14-day SLA tracking.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {requests.map((r) => (
                <article
                  key={r.id}
                  className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-heading text-base font-bold text-[#1B2321] truncate">
                        {r.userName}
                      </p>
                      <p className="text-xs text-[#4B5955] capitalize">
                        Request type: <strong>{r.requestType}</strong>
                      </p>
                    </div>
                    <StatusChip
                      label={r.status.replace("_", " ")}
                      tone={
                        r.status === "completed"
                          ? "moss"
                          : r.status === "declined"
                          ? "brick"
                          : "amber"
                      }
                      icon={r.status === "completed" ? "check" : "clock"}
                    />
                  </div>

                  <p className="text-[11px] text-[#4B5955] tabular-nums">
                    Submitted {formatAccraDateTime(r.createdAt)} · Due {formatAccraDateTime(r.dueAt)}
                  </p>

                  {r.outcomeNote && (
                    <p className="rounded-[10px] bg-[#FAF6EF] p-3 text-xs text-[#1B2321]">
                      <strong>Note:</strong> {r.outcomeNote}
                    </p>
                  )}

                  {(r.status === "open" || r.status === "in_review") && (
                    <div className="space-y-2.5 border-t border-[#F2ECE0] pt-3">
                      <input
                        value={noteById[r.id] ?? ""}
                        onChange={(e) => setNoteById((p) => ({ ...p, [r.id]: e.target.value }))}
                        placeholder="Compliance outcome note (required to complete/decline)…"
                        className="w-full min-h-[40px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void decide(r.id, "completed")}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-3 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {busyId === r.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Complete</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void decide(r.id, "declined")}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-3 text-xs font-semibold text-[#8B2323] disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
