"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Loader2,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { createQuoteRequestSchema } from "@/lib/domain/schemas";
import { formatAccraDateTime, formatGhs } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";
import { PushOptInCard } from "@/components/student/push-opt-in-card";
import { FieldError, fieldInputClass } from "@/components/ui/field-error";
import type { FloorName, RoomCategorySlug } from "@/lib/data/tewu-rooms";

interface CategoryOption {
  id: string;
  slug: RoomCategorySlug;
  name: string;
  bedsPerRoom: number;
  hasKitchen: boolean;
  pricePesewas: number;
  freeBeds: number;
}

interface ExistingQuote {
  id: string;
  quoteNo: string;
  categoryName: string;
  status: string;
  floorPreference: string;
  notes?: string;
  priceSnapshotPesewas: number;
  quotedAmountPesewas?: number;
  quoteNote?: string;
  paymentReference?: string;
  paymentProofUrl?: string;
  paymentVerifiedAt?: string;
  decisionReason?: string;
  submittedAt: string;
  allocation?: {
    roomNumber: string;
    bedNumber: string;
    floor: string;
    status: string;
  } | null;
}

const PHOTO_BY_SLUG: Record<RoomCategorySlug, string> = {
  "2-in-1-standard": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard": "/images/rooms/room-1in1.jpg",
  "2-in-1-standard-kitchen": "/images/rooms/room-2in1-standard.jpg",
  "1-in-1-standard-kitchen": "/images/rooms/room-1in1.jpg",
  "2-in-1-big-kitchen": "/images/rooms/room-2in1-big.jpg",
};

const FLOORS: (FloorName | "any")[] = [
  "any",
  "Ground Floor",
  "1st Floor",
  "2nd Floor",
  "3rd Floor",
  "4th Floor",
  "5th Floor",
];

const QUOTE_STEPS = [
  { key: "quote_requested", label: "Requested" },
  { key: "quoted", label: "Quoted" },
  { key: "paid_confirmed", label: "Paid" },
  { key: "allocated", label: "Room Assigned" },
];

function quoteStageIndex(status: string): number {
  if (status === "allocated" || status === "active" || status === "completed") return 3;
  if (status === "paid_confirmed" || status === "confirmed") return 2;
  if (status === "quoted" || status === "approved") return 1;
  return 0;
}

interface StudentInfo {
  fullName: string;
  studentNumber: string;
  institutionName: string;
  programme: string;
  level: string;
  gender: string;
  email: string;
  phone: string;
}

export function RequestQuoteForm({
  categories,
  semesterName,
  studentInfo,
  existingQuote,
}: {
  categories: CategoryOption[];
  semesterName: string;
  studentInfo?: StudentInfo;
  existingQuote: ExistingQuote | null;
}) {
  const router = useRouter();
  const [selectedSlug, setSelectedSlug] = useState<RoomCategorySlug>(
    categories[0]?.slug ?? "2-in-1-standard"
  );
  const [floorPreference, setFloorPreference] = useState<FloorName | "any">("any");
  const [notes, setNotes] = useState("");
  const [acceptHouseRules, setAcceptHouseRules] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<ExistingQuote | null>(existingQuote);
  const [paymentRef, setPaymentRef] = useState(existingQuote?.paymentReference ?? "");
  const [paymentProofUrl, setPaymentProofUrl] = useState(existingQuote?.paymentProofUrl ?? "");
  const [submittingRef, setSubmittingRef] = useState(false);
  const [refMsg, setRefMsg] = useState<string | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const [waAutoStatus, setWaAutoStatus] = useState<"idle" | "opened" | "blocked">("idle");

  function buildWhatsAppMessage(q: ExistingQuote) {
    const amt = q.quotedAmountPesewas ?? q.priceSnapshotPesewas;
    const amtLabel = q.quotedAmountPesewas ? "Official quoted fee" : "Guide semester rate";
    const lines = [
      "Hello TEWU Client Service Desk,",
      "I have submitted a room quote request on the TEWU website.",
      "",
      `Reference: ${q.quoteNo}`,
      `Academic period: ${semesterName}`,
      `Status: ${q.status.replace(/_/g, " ")}`,
      `Submitted: ${formatAccraDateTime(q.submittedAt)}`,
      "",
      "Student Details:",
      studentInfo?.fullName ? `Name: ${studentInfo.fullName}` : null,
      studentInfo?.gender ? `Gender: ${studentInfo.gender}` : null,
      studentInfo?.institutionName ? `Institution: ${studentInfo.institutionName}` : null,
      studentInfo?.studentNumber ? `Student ID: ${studentInfo.studentNumber}` : null,
      studentInfo?.programme
        ? `Programme: ${studentInfo.programme}${studentInfo.level ? ` (${studentInfo.level})` : ""}`
        : null,
      studentInfo?.phone ? `Phone: ${studentInfo.phone}` : null,
      studentInfo?.email ? `Email: ${studentInfo.email}` : null,
      "",
      "Room Request:",
      `Category: ${q.categoryName}`,
      `Floor preference: ${q.floorPreference}`,
      `${amtLabel}: ${amt > 0 ? formatGhs(amt) : "Pending quote"}`,
      q.notes ? `Note: ${q.notes}` : null,
      "",
      "Please assist me with the official quote and bank payment details.",
    ].filter((line): line is string => line !== null);
    return lines.join("\n");
  }

  const selectedCategory = categories.find((c) => c.slug === selectedSlug) ?? categories[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const parsed = createQuoteRequestSchema.safeParse({
      categorySlug: selectedSlug,
      floorPreference,
      notes: notes.trim() || undefined,
      acceptHouseRules,
    });

    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        categorySlug: errs.categorySlug?.[0] ?? "",
        floorPreference: errs.floorPreference?.[0] ?? "",
        notes: errs.notes?.[0] ?? "",
        acceptHouseRules: errs.acceptHouseRules?.[0] ?? "",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) {
          const next: Record<string, string> = {};
          for (const [k, v] of Object.entries(json.errors as Record<string, string[]>)) {
            if (v?.[0]) next[k] = v[0];
          }
          setFieldErrors(next);
        }
        setError(json.detail ?? "Could not submit your quote request.");
        return;
      }

      const nextQuote: ExistingQuote = {
        id: json.data.id,
        quoteNo: json.data.quoteNo,
        categoryName: selectedCategory?.name ?? selectedSlug,
        status: json.data.status,
        floorPreference,
        notes: notes.trim() || undefined,
        priceSnapshotPesewas: json.data.priceSnapshotPesewas,
        submittedAt: new Date().toISOString(),
        allocation: null,
      };
      setSubmittedQuote(nextQuote);
      // Try opening the Client Service Desk WhatsApp DM right after persisting to DB
      const waTarget = `https://wa.me/233275599559?text=${encodeURIComponent(buildWhatsAppMessage(nextQuote))}`;
      const win = window.open(waTarget, "_blank", "noopener,noreferrer");
      setWaAutoStatus(win ? "opened" : "blocked");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const TERMINAL_STATUSES = new Set(["rejected", "cancelled", "lapsed", "completed"]);

  if (submittedQuote && !TERMINAL_STATUSES.has(submittedQuote.status)) {
    const activeIdx = quoteStageIndex(submittedQuote.status);
    const displayAmount = submittedQuote.quotedAmountPesewas ?? submittedQuote.priceSnapshotPesewas;
    const waMessage = buildWhatsAppMessage(submittedQuote);
    const waUrl = `https://wa.me/233275599559?text=${encodeURIComponent(waMessage)}`;

    return (
      <div className="space-y-6 max-w-3xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
            {semesterName}
          </p>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
            Quote {submittedQuote.quoteNo}
          </h1>
        </div>

        <section className="rounded-[16px] border border-[#DFD6C5] bg-white p-6 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#4B5955]">Requested Category</p>
              <p className="font-heading text-xl font-bold text-[#0E4A46]">
                {submittedQuote.categoryName}
              </p>
              <p className="text-xs text-[#4B5955]">
                Submitted {formatAccraDateTime(submittedQuote.submittedAt)} · Floor: {submittedQuote.floorPreference}
              </p>
            </div>
            <StatusChip
              label={submittedQuote.status.replace(/_/g, " ")}
              tone={
                submittedQuote.status === "allocated" || submittedQuote.status === "active"
                  ? "moss"
                  : submittedQuote.status === "paid_confirmed"
                    ? "teal"
                    : "amber"
              }
              icon={submittedQuote.allocation ? "check" : "clock"}
            />
          </div>

          {/* 4-Step RFQ Progress */}
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUOTE_STEPS.map((st, idx) => {
              const done = idx <= activeIdx;
              return (
                <li key={st.key} className="space-y-1.5">
                  <div className={`h-1.5 rounded-full ${done ? "bg-[#0E4A46]" : "bg-[#E6DEC9]"}`} />
                  <span
                    className={`flex items-center gap-1.5 text-xs ${
                      done ? "font-semibold text-[#0E4A46]" : "text-[#4B5955]"
                    }`}
                  >
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#2F7D4F] shrink-0" />}
                    <span>{st.label}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Amount & Bank Payment Note */}
          <div className="rounded-[12px] bg-[#FAF6EF] border border-[#DFD6C5] p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#4B5955]">
                {submittedQuote.quotedAmountPesewas ? "Official Quoted Fee" : "Guide Semester Rate"}
              </span>
              <span className="font-heading text-xl font-bold text-[#0E4A46] tabular-nums">
                {displayAmount > 0 ? formatGhs(displayAmount) : "Pending quote"}
              </span>
            </div>

            {submittedQuote.quoteNote && (
              <p className="text-xs text-[#1B2321] leading-relaxed pt-1 border-t border-[#DFD6C5]/70">
                <strong>Management note:</strong> {submittedQuote.quoteNote}
              </p>
            )}

            {submittedQuote.paymentReference && (
              <p className="text-xs text-[#2F7D4F] font-medium">
                Bank payment reference submitted (Ref: {submittedQuote.paymentReference})
              </p>
            )}
          </div>

          {/* Request received / details */}
          <div className="rounded-[12px] border border-[#CFE3DE] bg-[#F3F8F7] p-5 space-y-4">
            <div>
              <p className="text-sm font-semibold text-[#0E4A46]">Request saved on TEWU website</p>
              <p className="mt-1 text-xs text-[#4B5955] leading-relaxed">
                {waAutoStatus === "blocked"
                  ? "Your browser blocked the automatic WhatsApp pop-up. Tap the button below to send your full request details to the Client Service Desk on WhatsApp (+233 27 559 9559)."
                  : waAutoStatus === "opened"
                    ? "Your request is saved on the portal and WhatsApp opened in a new tab. If you did not see it, tap the button below."
                    : "Your quote request is saved on the TEWU portal for management. Send the full details to the Client Service Desk on WhatsApp for faster follow-up."}
              </p>
            </div>
            <dl className="grid gap-2.5 text-xs text-[#1B2321] sm:grid-cols-2">
              <div><dt className="text-[#4B5955]">Reference</dt><dd className="font-mono font-semibold">{submittedQuote.quoteNo}</dd></div>
              <div><dt className="text-[#4B5955]">Academic period</dt><dd className="font-semibold">{semesterName}</dd></div>
              <div><dt className="text-[#4B5955]">Status</dt><dd className="font-semibold capitalize">{submittedQuote.status.replace(/_/g, " ")}</dd></div>
              <div><dt className="text-[#4B5955]">Submitted (Accra)</dt><dd className="font-semibold">{formatAccraDateTime(submittedQuote.submittedAt)}</dd></div>
              {studentInfo?.fullName && (
                <div><dt className="text-[#4B5955]">Student name</dt><dd className="font-semibold">{studentInfo.fullName}</dd></div>
              )}
              {studentInfo?.gender && (
                <div><dt className="text-[#4B5955]">Gender</dt><dd className="font-semibold capitalize">{studentInfo.gender}</dd></div>
              )}
              {studentInfo?.institutionName && (
                <div><dt className="text-[#4B5955]">Institution &amp; ID</dt><dd className="font-semibold">{studentInfo.institutionName}{studentInfo.studentNumber ? ` · ${studentInfo.studentNumber}` : ""}</dd></div>
              )}
              {studentInfo?.programme && (
                <div><dt className="text-[#4B5955]">Programme &amp; level</dt><dd className="font-semibold">{studentInfo.programme}{studentInfo.level ? ` (${studentInfo.level})` : ""}</dd></div>
              )}
              {studentInfo?.phone && (
                <div><dt className="text-[#4B5955]">Phone</dt><dd className="font-semibold tabular-nums">{studentInfo.phone}</dd></div>
              )}
              {studentInfo?.email && (
                <div><dt className="text-[#4B5955]">Email</dt><dd className="font-semibold break-all">{studentInfo.email}</dd></div>
              )}
              <div><dt className="text-[#4B5955]">Room category</dt><dd className="font-semibold">{submittedQuote.categoryName}</dd></div>
              <div><dt className="text-[#4B5955]">Floor preference</dt><dd className="font-semibold">{submittedQuote.floorPreference}</dd></div>
              <div><dt className="text-[#4B5955]">{submittedQuote.quotedAmountPesewas ? "Official quoted fee" : "Guide semester rate"}</dt><dd className="font-semibold tabular-nums">{displayAmount > 0 ? formatGhs(displayAmount) : "Pending quote"}</dd></div>
            </dl>
            {submittedQuote.notes && (
              <p className="text-xs text-[#4B5955]"><span className="font-medium text-[#1B2321]">Your note:</span> {submittedQuote.notes}</p>
            )}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white hover:bg-[#1DA851] transition-colors"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Send request on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(waMessage);
                    setCopiedWa(true);
                    setTimeout(() => setCopiedWa(false), 2500);
                  } catch {
                    setCopiedWa(false);
                  }
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#DFD6C5] bg-white px-4 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
              >
                {copiedWa ? "Copied details" : "Copy message"}
              </button>
            </div>
            <p className="text-[11px] text-[#4B5955]">Opens WhatsApp prefilled to Client Service Desk (+233 27 559 9559).</p>
          </div>

          {/* Assigned Room Confirmation */}
          {!submittedQuote.allocation && <PushOptInCard compact />}
          {submittedQuote.allocation ? (
            <div className="rounded-[12px] bg-[#0E4A46] p-5 text-white flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#EBD2A4]">
                  Room &amp; Bed Assigned
                </p>
                <p className="font-heading text-2xl font-bold">
                  Room {submittedQuote.allocation.roomNumber} · {submittedQuote.allocation.bedNumber}
                </p>
                <p className="text-xs text-white/80">{submittedQuote.allocation.floor}</p>
              </div>
              <Link
                href="/student/room"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B34E28] px-5 text-sm font-semibold text-white hover:bg-[#963F1E]"
              >
                <BedDouble className="h-4 w-4" />
                <span>View My Room</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4 border-t border-[#F2ECE0] pt-4">
              {(submittedQuote.status === "quoted" || submittedQuote.status === "approved" || submittedQuote.status === "quote_requested" || submittedQuote.status === "submitted") && (
                <div className="rounded-[12px] border border-[#DFD6C5] bg-white p-4 space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1B2321]">I’ve paid — submit bank reference & proof</p>
                    <p className="text-xs text-[#4B5955] mt-1">
                      After bank transfer/branch deposit, enter your reference and upload a screenshot/photo of the payment proof so management can confirm and allocate your room.
                    </p>
                  </div>
                  {refMsg && <p role="status" className="text-xs font-medium text-[#2F7D4F]">{refMsg}</p>}
                  <div className="grid gap-3">
                    <input
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder="e.g. bank transfer / teller reference"
                      className="min-h-[44px] w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-3.5 text-sm"
                    />
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#1B2321]">Proof of payment (image, max 1.5MB)</label>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 1_500_000) { setError("Payment proof image must be 1.5MB or smaller."); e.target.value = ""; return; }
                          const reader = new FileReader();
                          reader.onload = () => {
                            const result = typeof reader.result === "string" ? reader.result : "";
                            setPaymentProofUrl(result);
                          };
                          reader.readAsDataURL(file);
                        }}
                        className="block w-full text-xs text-[#4B5955] file:mr-3 file:rounded-full file:border-0 file:bg-[#EAF4F2] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#0E4A46]"
                      />
                      {paymentProofUrl && (
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={paymentProofUrl} alt="Payment proof preview" className="h-20 w-20 rounded-[10px] border border-[#DFD6C5] object-cover bg-[#FAF6EF]" />
                          <span className="text-[11px] text-[#4B5955]">Proof attached. You can replace it before/after submitting.</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <button
                        type="button"
                        disabled={submittingRef}
                        onClick={async () => {
                          setRefMsg(null);
                          setError(null);
                          const ref = paymentRef.trim();
                          if (ref.length < 3) { setError("Enter a valid payment reference (at least 3 characters)."); return; }
                          if (ref.length > 80) { setError("Payment reference is too long (max 80 characters)."); return; }
                          if (!paymentProofUrl) { setError("Upload a proof of payment image (PNG/JPG/WEBP, max 1.5MB)."); return; }
                          if (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(paymentProofUrl)) { setError("Proof of payment must be a PNG, JPG, or WEBP image."); return; }
                          setSubmittingRef(true);
                          try {
                            const res = await fetch(`/api/v1/quotes/${submittedQuote.id}/submit-payment`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ paymentReference: ref, paymentProofUrl: paymentProofUrl || undefined }),
                            });
                            const json = await res.json();
                            if (!res.ok) { setError(json.detail ?? "Could not submit payment reference."); return; }
                            setSubmittedQuote({ ...submittedQuote, paymentReference: ref, paymentProofUrl: paymentProofUrl || submittedQuote.paymentProofUrl });
                            setRefMsg("Payment reference/proof submitted. Management will confirm your payment.");
                          } catch {
                            setError("Network error while submitting payment reference.");
                          } finally {
                            setSubmittingRef(false);
                          }
                        }}
                        className="min-h-[44px] rounded-full bg-[#0E4A46] px-5 text-sm font-semibold text-white hover:bg-[#0A3835] disabled:opacity-60"
                      >
                        {submittingRef ? "Submitting..." : "Submit reference & proof"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a
                  href="tel:+233275599559"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#0E4A46] hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Client Service Desk: +233 27 559 9559</span>
                </a>
                <Link
                  href="/student"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#DFD6C5] px-5 text-xs font-semibold text-[#1B2321] hover:border-[#0E4A46]"
                >
                  <span>Back to Overview</span>
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B34E28]">
          {semesterName} · Request for Quote
        </p>
        <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#1B2321]">
          Request a room quote
        </h1>
        <p className="mt-1 text-sm text-[#4B5955]">
          Choose your preferred room type. Management sends your official fee and bank transfer details, then assigns your room and bed once payment clears.
        </p>
      </div>

      {existingQuote?.status === "cancelled" && (
        <div
          role="status"
          className="rounded-[12px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 py-3 text-sm text-[#4B5955]"
        >
          Your previous quote ({existingQuote.quoteNo}) was cancelled. You can submit a new room quote request below.
        </div>
      )}

      {existingQuote?.status === "rejected" && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]"
        >
          Your previous request ({existingQuote.quoteNo}) was declined: {existingQuote.decisionReason ?? "Please submit a new request or call the service desk."}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#E8BDBD] bg-[#FBEAEA] px-4 py-3 text-sm text-[#8B2323]"
        >
          {error}
        </div>
      )}

      {/* Room Category Picker */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#1B2321]">1. Pick your room category</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const selected = cat.slug === selectedSlug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedSlug(cat.slug)}
                className={`overflow-hidden rounded-[14px] border text-left transition-all ${
                  selected
                    ? "border-[#0E4A46] ring-2 ring-[#0E4A46]/20 bg-white"
                    : "border-[#DFD6C5] bg-white hover:border-[#0E4A46]/60"
                }`}
              >
                <div className="relative h-32 w-full bg-[#0E4A46]">
                  <Image
                    src={PHOTO_BY_SLUG[cat.slug]}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  {selected && (
                    <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0E4A46] text-white">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="font-heading text-sm font-bold text-[#1B2321]">{cat.name}</p>
                  <p className="text-[11px] text-[#4B5955]">
                    {cat.bedsPerRoom} {cat.bedsPerRoom === 1 ? "bed" : "beds"} ·{" "}
                    {cat.hasKitchen ? "Kitchenette" : "Standard"} · {cat.freeBeds} open
                  </p>
                  <p className="font-heading text-sm font-bold text-[#0E4A46] tabular-nums">
                    {formatGhs(cat.pricePesewas)} / sem
                  </p>
                </div>
              </button>
            );
          })}
        </div>
        <FieldError id="categorySlug-error" message={fieldErrors.categorySlug} />
      </div>

      {/* Preferences & Notes */}
      <div className="rounded-[14px] border border-[#DFD6C5] bg-white p-5 sm:p-6 space-y-4">
        <p className="text-sm font-semibold text-[#1B2321]">2. Stay preferences</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="floorPreference" className="block text-xs font-medium text-[#1B2321] mb-1.5">
              Preferred floor (subject to availability)
            </label>
            <select
              id="floorPreference"
              value={floorPreference}
              onChange={(e) => setFloorPreference(e.target.value as FloorName | "any")}
              className={fieldInputClass(Boolean(fieldErrors.floorPreference))}
            >
              {FLOORS.map((f) => (
                <option key={f} value={f}>
                  {f === "any" ? "Any available floor" : f}
                </option>
              ))}
            </select>
            <FieldError id="floorPreference-error" message={fieldErrors.floorPreference} />
          </div>

          <div className="rounded-[10px] bg-[#FAF6EF] border border-[#DFD6C5] p-3.5 flex items-start gap-2.5 text-xs text-[#4B5955]">
            <ShieldCheck className="h-4 w-4 text-[#0E4A46] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Rooms are strictly matched by gender. Management allocates your exact room and bed after verifying bank payment.
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="block text-xs font-medium text-[#1B2321] mb-1.5">
            Notes for management (optional)
          </label>
          <textarea
            id="notes"
            rows={3}
            maxLength={400}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferred check-in date, roommate request, or accessibility needs…"
            className="w-full rounded-[10px] border border-[#DFD6C5] bg-[#FAF6EF] px-4 py-3 text-sm outline-none focus:border-[#0E4A46]"
          />
          <FieldError id="notes-error" message={fieldErrors.notes} />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#1B2321] cursor-pointer">
          <input
            type="checkbox"
            checked={acceptHouseRules}
            onChange={(e) => {
              setAcceptHouseRules(e.target.checked);
              if (e.target.checked) setFieldErrors((p) => ({ ...p, acceptHouseRules: "" }));
            }}
            className="mt-0.5 h-4 w-4 rounded border-[#DFD6C5] accent-[#0E4A46]"
          />
          <span>
            I have read and agree to the{" "}
            <Link href="/house-rules" className="font-semibold text-[#0E4A46] underline">
              Tewu Hospitality House Rules
            </Link>{" "}
            and understand stays run on the UPSA academic calendar.
          </span>
        </label>
        <FieldError id="acceptHouseRules-error" message={fieldErrors.acceptHouseRules} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#4B5955]">
          Guide fee:{" "}
          <strong className="font-heading text-sm text-[#0E4A46] tabular-nums">
            {selectedCategory ? formatGhs(selectedCategory.pricePesewas) : "—"}
          </strong>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B34E28] px-7 text-sm font-semibold text-white hover:bg-[#963F1E] transition-colors disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting quote request…</span>
            </>
          ) : (
            <>
              <span>Submit Quote Request</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
