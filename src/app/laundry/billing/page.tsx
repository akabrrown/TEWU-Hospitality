"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Loader2 } from "lucide-react";
import { AppShell } from "@/components/shell/app-shell";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import { addLaundryChargeSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime, formatGhs } from "@/lib/format";

interface ResidentOption {
  id: string;
  fullName: string;
  roomNumber: string;
}

interface LaundryLine {
  id: string;
  invoiceNo: string;
  studentName: string;
  roomNumber: string;
  description: string;
  amountPesewas: number;
  createdAt: string;
}

type ServiceType =
  | "Duvet / Comforter Wash"
  | "Express Same-Day Wash"
  | "Ironing Bundle"
  | "Stain Treatment"
  | "Extra Load";

const SERVICE_PRESETS: { label: ServiceType; ghs: number }[] = [
  { label: "Duvet / Comforter Wash", ghs: 45 },
  { label: "Express Same-Day Wash", ghs: 30 },
  { label: "Ironing Bundle", ghs: 20 },
  { label: "Stain Treatment", ghs: 15 },
  { label: "Extra Load", ghs: 25 },
];

export default function LaundryBillingPage() {
  const [residents, setResidents] = useState<ResidentOption[]>([]);
  const [lines, setLines] = useState<LaundryLine[]>([]);
  const [studentId, setStudentId] = useState("");
  const [service, setService] = useState<ServiceType>("Duvet / Comforter Wash");
  const [amountGhs, setAmountGhs] = useState("45");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/v1/laundry/billing", { credentials: "same-origin" });
    if (res.ok) {
      const json = await res.json();
      const resList = (json.data.residents ?? []) as ResidentOption[];
      setResidents(resList);
      setLines(json.data.laundryLines ?? []);
      setStudentId((prev) => prev || resList[0]?.id || "");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsed = addLaundryChargeSchema.safeParse({
      studentId,
      service,
      amountGhs: Number(amountGhs),
      note: note || undefined,
    });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        studentId: errs.studentId?.[0],
        amountGhs: errs.amountGhs?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/laundry/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.detail ?? "Could not add laundry charge.");
        return;
      }
      setFeedback(
        `Added ${formatGhs(parsed.data.amountGhs * 100)} (${parsed.data.service}) to ${json.data.studentName}'s invoice (${json.data.invoiceNo}).`
      );
      setNote("");
      setFieldErrors({});
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell role="laundry_staff" userName="Gifty Adjei">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B34E28]">
            Scoped Invoice Add-Ons · RBAC Protected
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0E4A46]">
            Add-On Laundry Billing
          </h1>
          <p className="mt-1 text-sm text-[#4B5955]">
            Post extra paid laundry services (duvets, express wash, ironing) directly onto a resident&apos;s semester invoice.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-5 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-heading text-base font-bold text-[#0E4A46] flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#B34E28]" aria-hidden="true" />
              <span>Post Laundry Add-On Line</span>
            </h2>

            {feedback && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[10px] border border-[#B9DFC8] bg-[#E6F3EB] px-3.5 py-2.5 text-xs font-medium text-[#1E5936]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#E8BDBD] bg-[#FBEAEA] px-3.5 py-2.5 text-xs font-medium text-[#8B2323]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="bRes" className="block text-xs font-semibold mb-1">
                Resident
              </label>
              <select
                id="bRes"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className={fieldInputClass(Boolean(fieldErrors.studentId))}
              >
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} (Rm {r.roomNumber})
                  </option>
                ))}
              </select>
              <FieldError id="bRes-err" message={fieldErrors.studentId} />
            </div>

            <div>
              <p className="block text-xs font-semibold mb-1.5">Service preset</p>
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
                {SERVICE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setService(p.label);
                      setAmountGhs(String(p.ghs));
                    }}
                    className={`min-h-[40px] sm:min-h-[36px] flex items-center justify-between sm:justify-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      service === p.label
                        ? "border-[#0E4A46] bg-[#0E4A46] text-white"
                        : "border-[#DFD6C5] bg-[#FAF6EF] text-[#1B2321]"
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="tabular-nums opacity-85">GH₵ {p.ghs}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bAmt" className="block text-xs font-semibold mb-1">
                  Charge (GH₵)
                </label>
                <input
                  id="bAmt"
                  type="number"
                  min={5}
                  max={500}
                  step="1"
                  value={amountGhs}
                  onChange={(e) => {
                    setAmountGhs(e.target.value);
                    if (fieldErrors.amountGhs) setFieldErrors((p) => ({ ...p, amountGhs: undefined }));
                  }}
                  className={`${fieldInputClass(Boolean(fieldErrors.amountGhs))} tabular-nums`}
                />
                <FieldError id="bAmt-err" message={fieldErrors.amountGhs} />
              </div>
              <div>
                <label htmlFor="bNote" className="block text-xs font-semibold mb-1">
                  Tag / Note
                </label>
                <input
                  id="bNote"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. TW-L-034"
                  className={fieldInputClass(false)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Post Charge to Invoice</span>
            </button>
          </form>

          <section className="lg:col-span-7 rounded-[16px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-heading text-base font-bold text-[#0E4A46]">
              Posted Laundry Add-On Lines ({lines.length})
            </h2>
            {lines.length === 0 ? (
              <p className="rounded-[12px] bg-[#FAF6EF] p-8 text-center text-xs text-[#4B5955]">
                No extra laundry charges posted yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#F2ECE0]">
                {lines.map((l) => (
                  <li key={l.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1B2321]">
                        {l.studentName} <span className="font-normal text-xs text-[#4B5955]">(Rm {l.roomNumber})</span>
                      </p>
                      <p className="text-xs text-[#4B5955]">{l.description}</p>
                      <p className="text-[11px] text-[#4B5955] tabular-nums">
                        {l.invoiceNo} · {formatAccraDateTime(l.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 font-heading text-sm font-extrabold text-[#0E4A46] tabular-nums">
                      {formatGhs(l.amountPesewas)}
                    </span>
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
