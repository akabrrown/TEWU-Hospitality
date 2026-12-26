import { redirect } from "next/navigation";
import { CheckCircle2, Tag } from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { tewuEngine } from "@/lib/domain/engine";
import { AppShell } from "@/components/shell/app-shell";
import { StatusChip } from "@/components/ui/status-chip";
import { formatAccraDateTime } from "@/lib/format";

export default async function LaundryHistoryPage() {
  const session = await getServerSession();
  if (!session || session.role !== "laundry_staff") {
    redirect("/login");
  }

  const all = tewuEngine.laundryRequests;
  const collected = all.filter((l) => l.status === "collected");
  const discrepancies = all.filter(
    (l) => l.verifiedCount !== undefined && l.verifiedCount !== l.itemCount
  );
  const totalGarments = all.reduce((s, l) => s + (l.verifiedCount ?? l.itemCount), 0);

  return (
    <AppShell role={session.role} userName={session.name}>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Quality &amp; Turnaround Log
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Collection History &amp; Count Audit
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Completed laundry batches and any garment-count discrepancies caught at intake.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-3 sm:p-4">
            <p className="text-[10px] sm:text-xs uppercase text-[#4B5955] truncate">Collected</p>
            <p className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-[#2F7D4F] tabular-nums">
              {collected.length}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-3 sm:p-4">
            <p className="text-[10px] sm:text-xs uppercase text-[#4B5955] truncate">Total Items</p>
            <p className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-[#0E4A46] tabular-nums">
              {totalGarments}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-3 sm:p-4">
            <p className="text-[10px] sm:text-xs uppercase text-[#4B5955] truncate">Count Alerts</p>
            <p className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-[#8F5B0C] tabular-nums">
              {discrepancies.length}
            </p>
          </div>
        </div>

        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-5 space-y-4">
          <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2F7D4F]" aria-hidden="true" />
            <span>All Logged Batches ({all.length})</span>
          </h2>

          {all.length === 0 ? (
            <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
              No laundry batches recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#F2ECE0]">
              {all.map((b) => {
                const mismatch = b.verifiedCount !== undefined && b.verifiedCount !== b.itemCount;
                return (
                  <li
                    key={b.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#1B2321]">{b.studentName}</p>
                        <span className="text-xs font-mono text-[#0E4A46]">Rm {b.roomNumber}</span>
                        {b.tagNo && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0E4A46]">
                            <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                            {b.tagNo}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4B5955]">
                        {b.verifiedCount !== undefined
                          ? `${b.verifiedCount} verified items`
                          : `${b.itemCount} items`}
                        {mismatch && (
                          <span className="ml-2 font-semibold text-[#8F5B0C]">
                            (submitted {b.itemCount})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">
                        Updated {formatAccraDateTime(b.updatedAt)}
                      </p>
                    </div>

                    <StatusChip
                      label={b.status}
                      tone={b.status === "collected" || b.status === "ready" ? "moss" : "amber"}
                      icon={b.status === "collected" ? "check" : "clock"}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
