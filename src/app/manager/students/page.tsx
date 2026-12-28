"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileCheck2, Phone, Search, XCircle } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime, formatGhs } from "@/lib/format";

interface StudentDoc {
  id: string;
  studentId: string;
  studentName?: string;
  type: string;
  fileName: string;
  verificationStatus: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  uploadedAt: string;
}

interface ManagerStudent {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  institutionName: string;
  programme: string;
  level: string;
  studentNumber: string;
  documentsVerified: boolean;
  roomNumber: string;
  bedNumber: string;
  allocationStatus: string;
  balancePesewas: number;
  documents: StudentDoc[];
}

export default function ManagerStudentsPage() {
  const [tab, setTab] = useState<"roster" | "documents">("roster");
  const [students, setStudents] = useState<ManagerStudent[]>([]);
  const [pendingDocs, setPendingDocs] = useState<StudentDoc[]>([]);
  const [search, setSearch] = useState("");
  const [rejectReasonById, setRejectReasonById] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    try {
      const res = await fetch("/api/v1/manager/students", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Could not load student directory.");
      const json = await res.json();
      setStudents(json.data.students ?? []);
      setPendingDocs(json.data.pendingDocuments ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load student directory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function decideDoc(documentId: string, decision: "verified" | "rejected") {
    setError(null);
    setFeedback(null);
    const reason = rejectReasonById[documentId]?.trim() ?? "";
    if (decision === "rejected" && reason.length < 3) {
      setError("Enter a clear rejection reason (at least 3 characters) before rejecting.");
      return;
    }

    setBusyId(documentId);
    try {
      const res = await fetch("/api/v1/manager/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, decision, reason: reason || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Document decision failed.");
        return;
      }
      setFeedback(`Document marked as ${decision}.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.roomNumber.toLowerCase().includes(q) ||
        s.institutionName.toLowerCase().includes(q) ||
        s.studentNumber.toLowerCase().includes(q)
    );
  }, [students, search]);

  return (
    <AppShell role="manager" userName="Kwesi Boateng">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
              Resident Management &amp; KYC
            </p>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
              Students &amp; Document Verification
            </h1>
            <p className="mt-1 text-sm text-[#4B5955]">
              Inspect student balances, room allocations, and verify uploaded ID &amp; admission documents.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Students and documents view"
            className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-full border border-[#DFD6C5] bg-[#F2ECE0] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "roster"}
              onClick={() => setTab("roster")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "roster" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Roster ({students.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "documents"}
              onClick={() => setTab("documents")}
              className={`min-h-[40px] sm:min-h-[38px] rounded-full px-3 sm:px-4 text-xs font-semibold transition-colors ${
                tab === "documents" ? "bg-[#0E4A46] text-white" : "text-[#4B5955]"
              }`}
            >
              Pending Docs ({pendingDocs.length})
            </button>
          </div>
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

        {tab === "roster" ? (
          <div className="space-y-4">
            <div className="relative w-full sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5955]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, room #, student ID, or school…"
                className="w-full min-h-[44px] rounded-full border border-[#DFD6C5] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0E4A46]"
              />
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="h-48 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
                <div className="h-48 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
                <div className="h-48 animate-pulse rounded-[16px] bg-[#F2ECE0]" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center text-xs text-[#4B5955]">
                No students match your search.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((s) => (
                  <article
                    key={s.id}
                    className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-heading text-base font-bold text-[#1B2321] truncate">
                            {s.fullName}
                          </h2>
                          <p className="text-xs text-[#4B5955] truncate">
                            {s.institutionName} · {s.level}
                          </p>
                          <p className="text-[11px] font-mono text-[#4B5955]">{s.studentNumber}</p>
                        </div>
                        <StatusChip
                          label={s.documentsVerified ? "Docs OK" : "Docs Pending"}
                          tone={s.documentsVerified ? "moss" : "amber"}
                          icon={s.documentsVerified ? "check" : "clock"}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-[#FAF6EF] p-3 text-xs">
                        <div>
                          <p className="text-[10px] uppercase text-[#4B5955]">Room &amp; Bed</p>
                          <p className="font-heading font-bold text-[#0E4A46]">
                            {s.roomNumber === "—" ? "Unassigned" : `Rm ${s.roomNumber} · ${s.bedNumber}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase text-[#4B5955]">Balance Due</p>
                          <p
                            className={`font-heading font-bold tabular-nums ${
                              s.balancePesewas > 0 ? "text-[#B34E28]" : "text-[#2F7D4F]"
                            }`}
                          >
                            {formatGhs(s.balancePesewas)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#F2ECE0] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <a
                        href={`tel:${s.phone}`}
                        className="inline-flex min-h-[32px] items-center gap-1 font-semibold text-[#0E4A46] hover:underline tabular-nums"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        {s.phone}
                      </a>
                      <span className="text-[11px] text-[#4B5955] truncate">{s.email}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : pendingDocs.length === 0 ? (
          <div className="rounded-[16px] border border-[#DFD6C5] bg-white p-10 text-center space-y-2">
            <FileCheck2 className="mx-auto h-7 w-7 text-[#2F7D4F]" aria-hidden="true" />
            <p className="font-heading text-base font-bold text-[#1B2321]">
              All student documents verified
            </p>
            <p className="text-xs text-[#4B5955]">
              New uploads from residents will appear here for KYC review.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pendingDocs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-heading text-base font-bold text-[#1B2321] truncate">
                      {doc.studentName}
                    </h2>
                    <p className="text-xs text-[#4B5955] capitalize">
                      {(doc.type ?? "document").replace(/_/g, " ")} ·{" "}
                      <span className="font-mono">{doc.fileName || "Document"}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#4B5955] tabular-nums">
                      Uploaded {formatAccraDateTime(doc.uploadedAt)}
                    </p>
                  </div>
                  <StatusChip label="Pending" tone="amber" icon="clock" />
                </div>

                <input
                  value={rejectReasonById[doc.id] ?? ""}
                  onChange={(e) =>
                    setRejectReasonById((p) => ({ ...p, [doc.id]: e.target.value }))
                  }
                  placeholder="Rejection reason (required only if rejecting)…"
                  className="w-full min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-xs"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => void decideDoc(doc.id, "verified")}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 text-xs font-semibold text-white hover:bg-[#0A3835] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Verify</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => void decideDoc(doc.id, "rejected")}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 text-xs font-semibold text-[#8B2323] hover:bg-[#F5D6D6] disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
