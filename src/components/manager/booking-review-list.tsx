"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime, formatGhs } from "@/lib/format";

interface BookingItem {
  id: string;
  bookingNo: string;
  studentName: string;
  institutionName: string;
  categorySlug: string;
  status: string;
  priceSnapshotPesewas: number;
  submittedAt: string;
}

export function BookingReviewList({ bookings }: { bookings: BookingItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function decide(id: string, action: "approve" | "reject", note?: string) {
    setBusyId(id);
    setMessage(null);
    const res = await fetch(`/api/v1/bookings/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason: note }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.detail ?? "Action failed.");
    } else {
      setRejectId(null);
      setReason("");
      router.refresh();
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-3">
      {message && (
        <div role="alert" className="rounded-[8px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-2.5 text-sm text-[#8B2323]">
          {message}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-[10px] border border-[#DFD6C5] bg-white p-6 text-sm text-[#4B5955]">
          No student applications waiting for review.
        </div>
      ) : (
        bookings.map((b) => (
          <div key={b.id} className="rounded-[10px] border border-[#DFD6C5] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-heading text-base font-bold text-[#1B2321]">
                  {b.studentName}{" "}
                  <span className="font-normal text-xs text-[#4B5955]">({b.bookingNo})</span>
                </p>
                <p className="text-xs text-[#4B5955]">
                  {b.institutionName} · {b.categorySlug.replaceAll("-", " ")} ·{" "}
                  <strong className="text-[#0E4A46] tabular-nums">{formatGhs(b.priceSnapshotPesewas)}</strong>
                </p>
                <p className="text-[11px] text-[#4B5955] mt-0.5">
                  Submitted {formatAccraDateTime(b.submittedAt)}
                </p>
              </div>
              <StatusChip
                label={b.status}
                tone={b.status === "approved" || b.status === "confirmed" || b.status === "active" ? "moss" : b.status === "rejected" ? "brick" : "amber"}
                icon={b.status === "rejected" ? "x" : b.status === "submitted" ? "clock" : "check"}
              />
            </div>

            {b.status === "submitted" && (
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 border-t border-[#F2ECE0] pt-3">
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => decide(b.id, "approve")}
                  className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0E4A46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A3835]"
                >
                  {busyId === b.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  <span>Approve &amp; Generate Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRejectId(rejectId === b.id ? null : b.id)}
                  className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-2 text-xs font-semibold text-[#8B2323]"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            )}

            {rejectId === b.id && (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter rejection reason (required)"
                  className="w-full sm:flex-1 min-h-[42px] rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3 text-xs"
                />
                <button
                  type="button"
                  disabled={busyId === b.id || reason.trim().length < 3}
                  onClick={() => decide(b.id, "reject", reason)}
                  className="min-h-[42px] w-full sm:w-auto rounded-full bg-[#A32D2D] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
